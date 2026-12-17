/** Recovery only changes local passes, never requests or attendance. */
export function recoverPassed(passed: readonly string[], all = false): string[] {
  return all ? [] : passed.slice(0, -1);
}

/** Any previously sent request excludes the plan, regardless of its current status. */
export function withoutRequested<T extends { id: string }>(plans: readonly T[], requested: readonly string[]): T[] {
  const ids = new Set(requested);
  return plans.filter(plan => !ids.has(plan.id));
}

/** Desktop screens without touch only offer the list view; mobile and tablet keep swipe and list. */
export function resolveDiscoveryView(requestedView: string | undefined, desktopOnly: boolean): 'swipe' | 'listado' {
  if (desktopOnly) return 'listado';
  return requestedView === 'listado' ? 'listado' : 'swipe';
}