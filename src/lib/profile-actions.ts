export function canDeleteAccount(userId: string | undefined, profileId: string | undefined): boolean {
  return Boolean(userId && profileId && userId === profileId);
}