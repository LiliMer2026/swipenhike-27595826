export function canDeleteAccount(userId: string | undefined, profileId: string | undefined): boolean {
  return Boolean(userId && profileId && userId === profileId);
}
/** The save button only appears when the form differs from what is stored. */
export function hasProfileChanges(saved: Record<string, string>, draft: Record<string, string>) {
  const keys = new Set([...Object.keys(saved), ...Object.keys(draft)]);
  return [...keys].some(key => (saved[key] ?? '') !== (draft[key] ?? ''));
}
