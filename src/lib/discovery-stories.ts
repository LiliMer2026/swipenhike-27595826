/** Published stories are explicit; only a small demo selection gets a preview. */
export function discoveryStories<T extends { id: string; demo: boolean }, P extends { id: string }>(published: P[], plans: T[]): (T | P)[] {
  const publishedPlans = new Set(published.map(story => story.id));
  return [...published, ...plans.filter(plan => plan.demo && !publishedPlans.has(plan.id)).slice(0, 5)];
}