export type SwipeDecision = 'join' | 'pass';

export function swipeDecision(distance: number): SwipeDecision | null {
  if (distance >= 80) return 'join';
  if (distance <= -80) return 'pass';
  return null;
}