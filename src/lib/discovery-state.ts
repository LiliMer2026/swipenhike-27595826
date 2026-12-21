/** Recovery only changes local passes, never requests or attendance. */
export function recoverPassed(passed: readonly string[], all = false): string[] {
  return all ? [] : passed.slice(0, -1);
}

/** A request the person withdrew ('cancelada') no longer hides its plan: they can ask to join again. */
export function blockingRequestIds(requests: readonly { meetup_id: string; status: string }[]): string[] {
  return requests.filter(request => request.status !== 'cancelada').map(request => request.meetup_id);
}

/** Any request still standing (pending, waiting, accepted or rejected) excludes the plan. */
export function withoutRequested<T extends { id: string }>(plans: readonly T[], requested: readonly string[]): T[] {
  const ids = new Set(requested);
  return plans.filter(plan => !ids.has(plan.id));
}

/** Desktop screens without touch only offer the list view; mobile and tablet keep swipe and list. */
export function resolveDiscoveryView(requestedView: string | undefined, desktopOnly: boolean): 'swipe' | 'listado' {
  if (desktopOnly) return 'listado';
  return requestedView === 'listado' ? 'listado' : 'swipe';
}