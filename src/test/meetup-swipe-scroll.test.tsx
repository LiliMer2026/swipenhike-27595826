import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeetupSwipe } from '@/components/meetup-swipe';
import type { Meetup } from '@/lib/meetups';

vi.mock('@/components/meetup-temperature', () => ({ useTemperature: () => null }));
const meetup: Meetup = {
  id: 'plan', title: 'Camino por el Retiro', sport: 'running', starts_at: '2026-12-20T10:00:00Z',
  location: 'Puerta de Alcalá', distance: 6, elevation: 0, pace: 6, spots: 5,
  car_spots: 0, demo: false, description: '', duration_min: 40, gear: [], hidden: false,
  image_key: 'running', image_path: null, lat: null, lng: null, no_children: false,
  organizer_archived_at: null, organizer_id: null, organizer_name: 'Organiza', route_url: '',
  safety: '', status: 'open', terrain: null, trek_pace: null, women_only: false, zone: null,
};

function pointer(node: HTMLElement, type: string, x: number, y: number) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    clientX: { value: x }, clientY: { value: y }, pointerId: { value: 1 },
    pointerType: { value: 'mouse' }, isPrimary: { value: true }, button: { value: 0 },
  });
  fireEvent(node, event);
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
function touch(node: HTMLElement, type: string, x: number, y: number) {
  const point = { identifier: 1, clientX: x, clientY: y };
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, { touches: { value: type === 'touchend' ? [] : [point] }, changedTouches: { value: [point] } });
  fireEvent(node, event);
  return event;
}
describe('Scroll sobre una tarjeta de Descubrir', () => {
  function setup() {
    const onDetail = vi.fn();
    render(<MeetupSwipe items={[meetup]} excluded={[]} onDetail={onDetail} onJoin={vi.fn()} onPass={vi.fn()} onUndo={vi.fn()} canUndo={false}/>);
    const card = screen.getByRole('article', { name: `Plan: ${meetup.title}` });
    const capture = vi.fn();
    Object.defineProperties(card, {
      setPointerCapture: { value: capture }, hasPointerCapture: { value: () => false },
    });
    const scroll = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    return { card, capture, scroll, onDetail };
  }
  it('deja el scroll vertical al navegador sin capturar ni desplazar manualmente la página', () => {
    const { card, capture, scroll, onDetail } = setup();
    pointer(card, 'pointerdown', 180, 300);
    expect(capture).not.toHaveBeenCalled();
    pointer(card, 'pointermove', 184, 240);
    pointer(card, 'pointercancel', 184, 240);
    fireEvent.click(screen.getByRole('button', { name: `Ver detalle de ${meetup.title}` }), { detail: 1 });
    expect(scroll).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
    expect(onDetail).not.toHaveBeenCalled();
  });
  it('captura solo el movimiento lateral y limpia el arrastre al cancelarse', () => {
    const { card, capture } = setup();
    pointer(card, 'pointerdown', 180, 300);
    pointer(card, 'pointermove', 230, 304);
    expect(capture).toHaveBeenCalledWith(1);
    expect(card).toHaveClass('is-dragging');
    pointer(card, 'pointercancel', 230, 304);
    expect(card).not.toHaveClass('is-dragging');
  });
  it('mantiene el swipe táctil aunque Safari cancele los eventos pointer', () => {
    const { card } = setup();
    touch(card, 'touchstart', 180, 300);
    const cancellation = new Event('pointercancel', { bubbles: true });
    Object.defineProperty(cancellation, 'pointerType', { value: 'touch' });
    fireEvent(card, cancellation);
    const move = touch(card, 'touchmove', 120, 308);
    expect(move.defaultPrevented).toBe(true);
    expect(card).toHaveClass('is-dragging');
    expect(card.style.getPropertyValue('--drag-x')).toBe('-60px');
  });
  it('no bloquea ni sustituye el scroll táctil vertical', () => {
    const { card, scroll } = setup();
    touch(card, 'touchstart', 180, 300);
    const move = touch(card, 'touchmove', 183, 230);
    expect(move.defaultPrevented).toBe(false);
    expect(card).not.toHaveClass('is-dragging');
    expect(scroll).not.toHaveBeenCalled();
  });
  it('no confunde el temblor inicial diagonal con scroll cuando después se desliza de lado', () => {
    const { card } = setup();
    touch(card, 'touchstart', 180, 300);
    touch(card, 'touchmove', 171, 311);
    const move = touch(card, 'touchmove', 120, 314);
    expect(move.defaultPrevented).toBe(true);
    expect(card.style.getPropertyValue('--drag-x')).toBe('-60px');
  });
});