/** Calendar day (yyyy-mm-dd) of a plan in Madrid time. */
export function madridDay(value: string | Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
}
/** Monday-first cells of a month; null pads the days before the 1st. `month` is 1-12. */
export function monthCells(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const pad = (value: number) => String(value).padStart(2, '0');
  return [...Array<null>(offset).fill(null), ...Array.from({ length: days }, (_, index) => `${year}-${pad(month)}-${pad(index + 1)}`)];
}
/** Plans still ahead, soonest first. */
export function upcomingPlans<T extends { starts_at: string; status: string }>(plans: T[], now = Date.now()) {
  return plans.filter(plan => new Date(plan.starts_at).getTime() > now && plan.status !== 'cancelada').sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

export type PlanStage = 'proxima' | 'terminada' | 'cancelada';
/** Where a plan sits in My plans: cancelled wins, then done or already past, otherwise upcoming. */
export function planStage(plan: { status: string; starts_at: string }, now: number): PlanStage {
  if (plan.status === 'cancelada') return 'cancelada';
  return plan.status === 'realizada' || new Date(plan.starts_at).getTime() <= now ? 'terminada' : 'proxima';
}
