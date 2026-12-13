export type SwipeDecision = 'join' | 'pass';

export function swipeDecision(distance: number): SwipeDecision | null {
  if (distance >= 80) return 'join';
  if (distance <= -80) return 'pass';
  return null;
}

export function swipeGesture(dx: number, dy: number, width: number): SwipeDecision | null {
  if (Math.abs(dx) <= Math.abs(dy) * 1.15) return null;
  const threshold = Math.min(80, Math.max(48, width * 0.22));
  if (dx >= threshold) return 'join';
  if (dx <= -threshold) return 'pass';
  return null;
}