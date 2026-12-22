import dns from 'node:dns';
import { MongoClient, Db, GridFSBucket } from 'mongodb';

const MONGODB_URI = process.env['MONGODB_URI'] || 'mongodb://127.0.0.1:27017/yds2026';
const MONGODB_DB_NAME = process.env['MONGODB_DB_NAME'] || 'yds2026';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore in non-Node runtimes
}


declare global {
  // eslint-disable-next-line no-var
  var _ydsMongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var _ydsMongoDb: Db | undefined;
  // eslint-disable-next-line no-var
  var _ydsGridFsBucket: GridFSBucket | undefined;
  // eslint-disable-next-line no-var
  var _ydsInitialized: boolean | undefined;
  var _ydsConnection: Promise<Db> | undefined;
}

export async function getMongoDb(): Promise<Db> {
  if (globalThis._ydsMongoDb && globalThis._ydsInitialized) {
    return globalThis._ydsMongoDb;
  }

  if (!globalThis._ydsConnection) {
    globalThis._ydsConnection = connectDatabase().catch(error => {
      globalThis._ydsConnection = undefined;
      throw error;
    });
  }
  return globalThis._ydsConnection;
}

async function connectDatabase(): Promise<Db> {
  if (!globalThis._ydsMongoClient) {
    const createClient = () =>
      new MongoClient(MONGODB_URI, {
        connectTimeoutMS: 10000,
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      });

    let newClient = createClient();
    try {
      await newClient.connect();
      globalThis._ydsMongoClient = newClient;
      console.log('[MongoDB] Connected to database successfully (connection cached on globalThis)');
    } catch (err: any) {
      const msg = String(err?.message || err);
      if (MONGODB_URI.startsWith('mongodb+srv://') && /querySrv|ETIMEOUT|EREFUSED|ESERVFAIL/i.test(msg)) {
        try {
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          await newClient.close().catch(() => {});
          newClient = createClient();
          await newClient.connect();
          globalThis._ydsMongoClient = newClient;
          console.log('[MongoDB] Connected to database using fallback DNS (8.8.8.8/1.1.1.1)');
        } catch (retryErr: any) {
          globalThis._ydsMongoClient = undefined;
          console.error('[MongoDB] Connection error (after DNS fallback):', retryErr?.message || retryErr);
          throw new Error(`Database connection failed: ${retryErr?.message || 'Unknown error'}`);
        }
      } else {
        globalThis._ydsMongoClient = undefined;
        console.error('[MongoDB] Connection error:', msg);
        if (MONGODB_URI.includes('127.0.0.1') || MONGODB_URI.includes('localhost')) {
          throw new Error(
            'MongoDB is not reachable at 127.0.0.1:27017. Please ensure your local MongoDB service is running, or set MONGODB_URI in your .env file to a MongoDB Atlas cluster URI (mongodb+srv://...).'
          );
        }
        throw new Error(`Database connection failed: ${err?.message || 'Unknown error'}`);
      }
    }
  }

  const db = globalThis._ydsMongoClient.db(MONGODB_DB_NAME);
  globalThis._ydsMongoDb = db;
  globalThis._ydsGridFsBucket = new GridFSBucket(db, { bucketName: 'images' });

  if (!globalThis._ydsInitialized) {
    await ensureIndexes(db);
    await seedDevelopers(db);
    globalThis._ydsInitialized = true;
  }

  return db;
}

export async function getGridFsBucket(): Promise<GridFSBucket> {
  await getMongoDb();
  if (!globalThis._ydsGridFsBucket) throw new Error('GridFS bucket not initialized');
  return globalThis._ydsGridFsBucket;
}

async function ensureIndexes(database: Db): Promise<void> {
  try {
    const col = database.collection('adminUsers');
    await col.createIndex({ email: 1 }, { unique: true });

    const apps = database.collection('applications');
    await apps.createIndex({ applicationId: 1 }, { unique: true });
    await apps.createIndex({ status: 1 });
    await apps.createIndex({ submittedAt: -1 });
    await apps.createIndex({ 'teamLeader.email': 1 });
    await apps.createIndex({ temporaryTeamName: 1 });
    await apps.createIndex({ 'teamLeader.collegeName': 1 });
    await apps.createIndex({ 'teamLeader.fullName': 1 });
    await apps.createIndex({ 'teamLeader.contactNumber': 1 });
    await apps.createIndex({ 'members.fullName': 1 });
    await apps.createIndex({ 'members.email': 1 });
    await apps.createIndex({ 'members.contactNumber': 1 });

    const parties = database.collection('parties');
    await parties.createIndex({ sortOrder: 1 });

    const sponsors = database.collection('sponsors');
    await sponsors.createIndex({ displayOrder: 1 });

    await database.collection('organisers').createIndex({ displayOrder: 1 });
    await database.collection('coOrganisers').createIndex({ displayOrder: 1 });
    await database.collection('developers').createIndex({ displayOrder: 1 });
    await database.collection('auditLogs').createIndex({ timestamp: -1 });
    await database.collection('images.files').createIndex({ 'metadata.sha256': 1 });
    const { ensureSansadIndexes } = await import('./sansad-db');
    await ensureSansadIndexes(database);
  } catch (err) {
    console.warn('[MongoDB] Index creation warning:', err);
  }
}

async function seedDevelopers(database: Db): Promise<void> {
  try {
    const col = database.collection('developers');
    const count = await col.countDocuments();
    if (count === 0) {
      const now = new Date().toISOString();
      await col.insertMany([
        {
          name: 'Shaik Adnan Hyder',
          githubUrl: null,
          linkedinUrl: 'https://www.linkedin.com/in/shaik-adnan-hyder/',
          photoId: '6b0f1abf1fa9da77807adebb',
          displayOrder: 1,
          createdAt: now,
          updatedAt: now,
        },
        {
          name: 'Muhammad Meraj Uddin',
          githubUrl: null,
          linkedinUrl: 'https://www.linkedin.com/in/mohammed-meraj-uddin-0751a6396',
          photoId: '6b0f1957e7968b4dc7ba1154',
          displayOrder: 3,
          createdAt: now,
          updatedAt: now,
        },
      ]);
      console.log('[MongoDB] Seeded developer records');
    }
  } catch (err) {
    console.warn('[MongoDB] Developer seeding warning:', err);
  }
}
