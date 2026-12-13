export type Point = { lat: number; lng: number };
/** Reference point of each zone, used when a plan has no exact meeting-point position. Approximate by design. */
export const ZONE_POINTS: Record<string, Point> = {
  'Centro': { lat: 40.4168, lng: -3.7038 }, 'Norte': { lat: 40.48, lng: -3.69 }, 'Sur': { lat: 40.36, lng: -3.7 },
  'Este': { lat: 40.43, lng: -3.62 }, 'Oeste': { lat: 40.42, lng: -3.76 },
  'Sierra Norte': { lat: 40.93, lng: -3.63 }, 'Sierra de Guadarrama': { lat: 40.76, lng: -4.0 },
};
/** Straight-line distance in km. */
export function distanceKm(a: Point, b: Point) {
  const rad = (value: number) => value * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
/** Where a plan starts: its own position, else its zone's reference point, else unknown. */
export function meetupPoint(meetup: { lat: number | null; lng: number | null; zone: string | null }): Point | null {
  if (meetup.lat !== null && meetup.lng !== null) return { lat: meetup.lat, lng: meetup.lng };
  return (meetup.zone ? ZONE_POINTS[meetup.zone] : undefined) ?? null;
}
