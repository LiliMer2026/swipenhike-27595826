import { describe, expect, it } from 'vitest';
import { swipeDecision } from '@/lib/swipe';

describe('Decisiones sobre planes', () => {
  it('deslizar a la derecha elige unirse', () => {
    expect(swipeDecision(80)).toBe('join');
    expect(swipeDecision(160)).toBe('join');
  });
  it('deslizar a la izquierda pasa el plan', () => {
    expect(swipeDecision(-80)).toBe('pass');
    expect(swipeDecision(-160)).toBe('pass');
  });
  it('un movimiento corto no decide', () => {
    expect(swipeDecision(79)).toBeNull();
    expect(swipeDecision(-79)).toBeNull();
    expect(swipeDecision(0)).toBeNull();
  });
});