import { randomBytes, randomInt, createHash } from 'node:crypto';
import type { Db } from 'mongodb';

const PASSWORD_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+';

/** Generate a cryptographically secure random password (min 16 chars) with guaranteed character diversity. */
export function generateSecurePassword(length = 18): string {
  const len = Math.max(16, length);
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+';

  const chars: string[] = [
    upper[randomInt(upper.length)]!,
    lower[randomInt(lower.length)]!,
    digits[randomInt(digits.length)]!,
    symbols[randomInt(symbols.length)]!,
  ];

  for (let i = chars.length; i < len; i++) {
    chars.push(PASSWORD_CHARSET[randomInt(PASSWORD_CHARSET.length)]!);
  }

  // Fisher-Yates shuffle using crypto.randomInt
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = tmp;
  }

  return chars.join('');
}

export function generateReceiptId(): string {
  return `DIV-${randomBytes(6).toString('hex').toUpperCase()}`;
}

export function hashIdentifier(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

/** Strip HTML tags and control characters from user-submitted plain text. */
export function sanitizePlainText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/(?![\t\n\r])\p{Cc}/gu, (ch) => ch.charCodeAt(0) <= 127 ? '' : ch)
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLength);
}

export function assertSafeString(input: unknown, fieldName: string, maxLength = 500): string {
  if (typeof input !== 'string') {
    throw new Error(`VALIDATION_ERROR: ${fieldName} must be a string`);
  }
  const cleaned = sanitizePlainText(input, maxLength);
  if (!cleaned) {
    throw new Error(`VALIDATION_ERROR: ${fieldName} cannot be empty`);
  }
  return cleaned;
}

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Reject objects containing MongoDB operator keys like $where, $ne, $gt, etc. */
export function assertNoMongoOperators(value: unknown, depth = 0): void {
  if (depth > 8 || value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) assertNoMongoOperators(item, depth + 1);
    return;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k.startsWith('$') || k.includes('\0')) {
      throw new Error('VALIDATION_ERROR: Prohibited query operator detected');
    }
    assertNoMongoOperators(v, depth + 1);
  }
}

// ── Layered Rate Limiter (In-Memory Fast Path + Optional MongoDB Backing) ──

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const indexTasks = new WeakMap<Db, Promise<unknown>>();

function ensureRateIndexes(db: Db) {
  let pending = indexTasks.get(db);
  if (!pending) {
    const collection = db.collection('rateLimits');
    pending = Promise.all([
      collection.createIndex({ key: 1 }, { unique: true }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch(error => {
      indexTasks.delete(db);
      throw error;
    });
    indexTasks.set(db, pending);
  }
  return pending;
}

export function clearMemoryRateLimits() {
  memoryBuckets.clear();
}

export async function enforceRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  db?: Db | null;
}): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  const now = Date.now();
  const { key, maxRequests, windowMs, db } = params;

  // Periodic cleanup of expired memory buckets
  if (memoryBuckets.size > 5000) {
    for (const [k, bucket] of memoryBuckets.entries()) {
      if (bucket.resetAt <= now) memoryBuckets.delete(k);
    }
  }

  let bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    memoryBuckets.set(key, bucket);
  }

  bucket.count += 1;

  if (bucket.count > maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  if (db) {
    try {
      await ensureRateIndexes(db);
      // Expired rows can still exist until Mongo's next TTL sweep. Reset in
      // place so every Vercel instance counts against the same window.
      const active = { $gt: ['$expiresAt', new Date(now)] };
      const doc = await db.collection('rateLimits').findOneAndUpdate(
        { key },
        [{ $set: {
          count: { $cond: [active, { $add: ['$count', 1] }, 1] },
          expiresAt: { $cond: [active, '$expiresAt', new Date(now + windowMs)] },
        } }],
        { upsert: true, returnDocument: 'after' }
      );
      if (doc) {
        const count = Number(doc['count']);
        return {
          allowed: count <= maxRequests,
          remaining: Math.max(0, maxRequests - count),
          retryAfterSec: count <= maxRequests ? 0 :
            Math.max(1, Math.ceil((doc['expiresAt'].getTime() - now) / 1000)),
        };
      }
    } catch {
      // Fallback gracefully to memory bucket if rateLimits collection is unavailable
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.count),
    retryAfterSec: 0,
  };
}

export async function requireRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  db?: Db | null;
  message?: string;
}): Promise<void> {
  const res = await enforceRateLimit(params);
  if (!res.allowed) {
    throw new Error(
      params.message ||
        `RATE_LIMITED: Too many requests. Please try again in ${res.retryAfterSec} seconds.`
    );
  }
}
