export type Attendee = { profile_id: string; name: string; avatar_path: string | null; request_status: string; is_organizer: boolean };
/** Never treat pending, rejected or waiting requests as confirmed places. */
export function confirmedAttendees<T extends Attendee>(people: T[]): T[] {
  const seen = new Set<string>();
  return people.filter(person => {
    if ((!person.is_organizer && person.request_status !== 'aceptada') || seen.has(person.profile_id)) return false;
    seen.add(person.profile_id);
    return true;
  });
}