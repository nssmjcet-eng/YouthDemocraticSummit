import { partySnapshot } from "@/config/party-snapshot";

export type Party = {
  id: string;
  name: string;
  abbreviation?: string | null;
  classification?: string | null;
  formationDate?: string | null;
  region?: string;
  ideology?: string | null;
  historyDescription?: string | null;
  logoId?: string | null;
};

export function partyImage(party: Pick<Party, "logoId">) {
  if (!party.logoId) return null;
  const archived = partySnapshot.find((entry) => entry.logoId === party.logoId);
  return archived ? `/published-material/${archived.logoId}.webp` : `/api/images/${party.logoId}`;
}

export function partyLabel(party: Party) {
  return party.name.trim();
}
