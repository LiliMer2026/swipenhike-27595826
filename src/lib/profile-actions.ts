export function canDeleteAccount(userId: string | undefined, profileId: string | undefined): boolean {
  return Boolean(userId && profileId && userId === profileId);
}
/** The save button only appears when the form differs from what is stored. */
export function hasProfileChanges(saved: Record<string, string>, draft: Record<string, string>) {
  const keys = new Set([...Object.keys(saved), ...Object.keys(draft)]);
  return [...keys].some(key => (saved[key] ?? '') !== (draft[key] ?? ''));
}

/** Average of the stars a profile received, or null when nobody has rated it yet. */
export function averageStars(reviews: { stars: number }[]) {
  if (!reviews.length) return null;
  return Math.round((reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length) * 10) / 10;
}
/** The welcome onboarding shows once, right after sign-up: signed in, no profile yet, not seen on this device. */
export function shouldShowOnboarding(state: { ready: boolean; userId: string | null | undefined; hasProfile: boolean; seen: boolean }) {
  return state.ready && Boolean(state.userId) && !state.hasProfile && !state.seen;
}
