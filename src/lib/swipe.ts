export type SwipeDecision = 'join' | 'pass';
export type SwipeAxis = 'horizontal' | 'vertical';
/** Resolve intention after finger jitter, then keep it for the whole gesture. */
export function swipeAxis(dx: number, dy: number): SwipeAxis | null {
  // Allow initial thumb jitter before locking an axis for the full gesture.
  if (Math.hypot(dx, dy) < 16) return null;
  if (Math.abs(dx) > Math.abs(dy) * 1.15) return 'horizontal';
  if (Math.abs(dy) > Math.abs(dx) * 1.15) return 'vertical';
  return null;
}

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
/** Opening the Discover cover: a clearly upward drag, sized to the screen height. */
export function coverSwipe(dx: number, dy: number, height: number): boolean {
  if (-dy <= Math.abs(dx) * 1.15) return false;
  return -dy >= Math.min(120, Math.max(48, height * 0.12));
}

/** Stories close with a vertical downward swipe, never with a sideways gesture. */
export function storyDismissSwipe(dx: number, dy: number): boolean {
  return dy >= 64 && dy > Math.abs(dx) * 1.15;
}
