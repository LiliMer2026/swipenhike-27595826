/** Who may invite to a plan: its organizer or someone already accepted, while it is open and still ahead. Mirrors `can_invite_to_meetup` in the database. */
export function canInvite(plan: { status: string; starts_at: string; organizer_id: string | null }, userId: string | undefined, requestStatus: string | undefined, now: number) {
  if (!userId || plan.status !== 'activa' || new Date(plan.starts_at).getTime() <= now) return false;
  return plan.organizer_id === userId || requestStatus === 'aceptada';
}
/** Escapes the wildcards of a name search so typed text is matched literally. */
export function nameSearchPattern(text: string) { return `%${text.trim().replace(/[\\%_]/g, char => `\\${char}`)}%`; }
