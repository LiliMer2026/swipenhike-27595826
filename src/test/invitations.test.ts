import { describe, expect, it } from 'vitest';
import { canInvite, nameSearchPattern } from '@/lib/invitations';

const now = new Date('2026-12-13T12:00:00Z').getTime();
const plan = { status: 'activa', starts_at: '2026-12-20T08:00:00Z', organizer_id: 'org' };
describe('Invitaciones', () => {
  it('puede invitar quien organiza y cualquier persona con plaza aceptada', () => {
    expect(canInvite(plan, 'org', undefined, now)).toBe(true);
    expect(canInvite(plan, 'ana', 'aceptada', now)).toBe(true);
  });
  it('no puede invitar quien aún no está apuntada', () => {
    for (const status of [undefined, 'pendiente', 'espera', 'rechazada', 'cancelada']) expect(canInvite(plan, 'ana', status, now)).toBe(false);
    expect(canInvite(plan, undefined, 'aceptada', now)).toBe(false);
  });
  it('no se invita a quedadas pasadas, cerradas o canceladas', () => {
    expect(canInvite({ ...plan, starts_at: '2026-12-01T08:00:00Z' }, 'org', undefined, now)).toBe(false);
    expect(canInvite({ ...plan, status: 'cerrada' }, 'org', undefined, now)).toBe(false);
    expect(canInvite({ ...plan, status: 'cancelada' }, 'ana', 'aceptada', now)).toBe(false);
  });
  it('busca el nombre de forma literal', () => expect(nameSearchPattern(' 100%_a ')).toBe('%100\\%\\_a%'));
});
