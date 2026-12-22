const adminTabs = ['overview', 'applications', 'party-allocation', 'parties-config', 'results', 'compendium', 'sponsors', 'organisers', 'co-organisers', 'developers', 'storage', 'admins', 'audit', 'announcement', 'sansad-live'] as const;
export type AdminNavTab = typeof adminTabs[number];

export function adminTabSearch(search: Record<string, unknown>): { tab?: AdminNavTab } {
  const tab = adminTabs.find(value => value === search['tab']);
  return tab ? { tab } : {};
}
