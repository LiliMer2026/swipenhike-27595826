import { TREK_PACES } from './meetups';
export type PaceProfile = { zone: string; pace: number | null; trek_pace: string | null };
/** Why two people fit: same zone, running pace under 1 min/km apart, same trekking level. Mirrors the pace-warning thresholds. */
export function compatibility(me: PaceProfile, other: PaceProfile) {
  const reasons: string[] = [];
  if (me.pace !== null && other.pace !== null && Math.abs(Number(me.pace) - Number(other.pace)) < 1) reasons.push('Ritmo de running parecido');
  const levels: string[] = TREK_PACES.map(level => level.value);
  if (levels.includes(me.trek_pace ?? '') && me.trek_pace === other.trek_pace) reasons.push('Mismo nivel de trekking');
  const paceMatch = reasons.length > 0;
  if (me.zone.trim() && me.zone.trim().toLowerCase() === other.zone.trim().toLowerCase()) reasons.push('Misma zona');
  return { compatible: paceMatch, score: reasons.length, reasons };
}
/** Compatible people first by how much they share, then by name. */
export function compatibleProfiles<T extends PaceProfile & { name: string }>(me: PaceProfile, others: T[], limit = 12, dismissedIds: string[] = []) {
  const dismissed = new Set(dismissedIds);
  return others.filter(person => !('id' in person && typeof person.id === 'string' && dismissed.has(person.id))).map(person => ({ person, ...compatibility(me, person) })).filter(item => item.compatible)
    .sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name, 'es')).slice(0, limit);
}
