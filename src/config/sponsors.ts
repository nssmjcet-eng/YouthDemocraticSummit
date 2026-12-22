import { z } from "zod";

export const sponsorTiers = ["Platinum", "Gold", "Silver", "Bronze", "Other"] as const;
export const sponsorCategories = [
  ...sponsorTiers.map((tier) => tier + " Sponsor"),
  "Title Sponsor",
  "Co-Sponsor",
  "Associate Sponsor",
  "Powered By",
  "Knowledge Partner",
  "Media Partner",
  "Community Partner",
  "Outreach Partner",
];

export type Sponsor = {
  id: string;
  name: string;
  category: string;
  websiteUrl: string | null;
  logoId: string | null;
  displayOrder: number;
};

export type ManagedSponsor = Sponsor & {
  description: string;
  isActive: boolean;
};

export function sponsorTier(category: string) {
  const key = category
    .trim()
    .replace(/\s+sponsors?$/i, "")
    .toLowerCase();
  return sponsorTiers.find((tier) => tier.toLowerCase() === key) ?? "Other";
}

export function sponsorWebsite(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function groupSponsors<T extends Sponsor>(records: readonly T[]) {
  return sponsorTiers
    .map((tier) => ({
      tier,
      members: records
        .filter((s) => sponsorTier(s.category) === tier)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id, "en")),
    }))
    .filter(({ members }) => members.length);
}

export const sponsorId = z.string().regex(/^[a-f0-9]{24}$/i);
export const sponsorFields = z.object({
  id: sponsorId.optional(),
  name: z.string().trim().min(1).max(140),
  category: z.string().trim().min(1).max(100),
  websiteUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => !value || !!sponsorWebsite(value), "Enter an http or https website address.")
    .optional(),
  logoId: sponsorId.nullable().optional(),
  description: z.string().trim().max(2000).optional(),
  displayOrder: z.number().int().min(0).max(999999).optional(),
  isActive: z.boolean().optional(),
});
export const sponsorMove = z.object({ id: sponsorId, direction: z.enum(["up", "down"]) });
