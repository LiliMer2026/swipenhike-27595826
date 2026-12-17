/** Recovery only changes local passes, never requests or attendance. */
export function recoverPassed(passed: readonly string[], all = false): string[] {
  return all ? [] : passed.slice(0, -1);
}