type Person = {
  fullName?: string | undefined;
  email?: string | undefined;
  contactNumber?: string | undefined;
};
export type Roster = {
  applicationEmail?: string | undefined;
  teamLeader?: Person;
  members?: Person[];
};
export const duplicateNotice =
  "A name, phone number or email on this team is already registered. If two people share a name, please contact the organisers.";
export function identityKeys(roster: Roster, validate = false): string[] {
  const keys = new Set<string>();
  for (const person of [roster.teamLeader, ...(roster.members ?? [])]) {
    if (!person) continue;
    const name = person.fullName?.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
    const email = person.email?.trim().toLowerCase();
    const digits = person.contactNumber?.replace(/\D/g, "").replace(/^(?:0091|91)(\d{10})$/, "$1");
    for (const key of [
      name && "name:" + name,
      email && "email:" + email,
      digits && "phone:" + digits,
    ]) {
      if (!key) continue;
      if (validate && keys.has(key))
        throw Error(
          "DUPLICATE: A delegate appears twice in this roster. Check each name, phone number and email.",
        );
      keys.add(key);
    }
  }
  if (roster.applicationEmail) keys.add("email:" + roster.applicationEmail.trim().toLowerCase());
  return [...keys];
}
