import { describe, expect, it } from 'vitest';
import { swipeAxis, swipeDecision, swipeGesture } from '@/lib/swipe';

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

describe('Swipe móvil', () => {
  it('distingue la intención horizontal y el scroll sin decidir con el temblor de un toque', () => {
    expect(swipeAxis(5, 4)).toBeNull();
    expect(swipeAxis(30, 8)).toBe('horizontal');
    expect(swipeAxis(8, -30)).toBe('vertical');
    expect(swipeAxis(20, 20)).toBeNull();
  });
  it('no bloquea como vertical el pequeño inicio diagonal de un swipe lateral', () => {
    expect(swipeAxis(-9, 11)).toBeNull();
    expect(swipeAxis(-30, 14)).toBe('horizontal');
    expect(swipeAxis(9, 11)).toBeNull();
    expect(swipeAxis(30, 14)).toBe('horizontal');
    expect(swipeAxis(3, 20)).toBe('vertical');
  });
  it('adapta el recorrido mínimo a una tarjeta estrecha', () => {
    expect(swipeGesture(60, 8, 240)).toBe('join');
    expect(swipeGesture(-60, 8, 240)).toBe('pass');
    expect(swipeGesture(40, 0, 240)).toBeNull();
  });
  it('no decide al desplazar verticalmente o en diagonal', () => {
    expect(swipeGesture(70, 100, 240)).toBeNull();
    expect(swipeGesture(-80, 80, 240)).toBeNull();
  });
  it('mantiene el umbral de escritorio', () => {
    expect(swipeGesture(79, 0, 480)).toBeNull();
    expect(swipeGesture(80, 0, 480)).toBe('join');
  });
});
import { coverSwipe } from '@/lib/swipe';
describe('Portada de Descubrir', () => {
  it('se abre al deslizar hacia arriba', () => {
    expect(coverSwipe(0, -120, 844)).toBe(true);
    expect(coverSwipe(10, -75, 589)).toBe(true);
  });
  it('no se abre con un gesto corto, hacia abajo o de lado', () => {
    expect(coverSwipe(0, -40, 844)).toBe(false);
    expect(coverSwipe(0, 200, 844)).toBe(false);
    expect(coverSwipe(-150, -100, 844)).toBe(false);
  });
});

import { storyDismissSwipe } from '@/lib/swipe';
describe('Cerrar stories', () => {
  it('cierra al deslizar hacia abajo', () => {
    expect(storyDismissSwipe(5, 90)).toBe(true);
    expect(storyDismissSwipe(0, 64)).toBe(true);
  });
  it('no cierra con un toque, hacia arriba o de lado', () => {
    expect(storyDismissSwipe(0, 30)).toBe(false);
    expect(storyDismissSwipe(0, -100)).toBe(false);
    expect(storyDismissSwipe(90, 80)).toBe(false);
  });
});
