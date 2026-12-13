import { describe, expect, it } from 'vitest';
import { confirmedAttendees, type Attendee } from '@/lib/plan-attendees';
const person = (id: string, status: string, organizer = false): Attendee => ({ profile_id: id, name: id, avatar_path: null, request_status: status, is_organizer: organizer });
describe('Quiénes van a un plan', () => {
  it('incluye a quien organiza y a las personas con plaza aceptada', () => {
    expect(confirmedAttendees([person('organiza', 'organiza', true), person('paula', 'aceptada')]).map(p => p.profile_id)).toEqual(['organiza', 'paula']);
  });
  it('no muestra solicitudes pendientes, rechazadas, retiradas ni en espera como asistentes', () => {
    expect(confirmedAttendees(['pendiente', 'rechazada', 'cancelada', 'espera'].map(status => person(status, status)))).toEqual([]);
  });
  it('no duplica a una persona', () => {
    expect(confirmedAttendees([person('paula', 'organiza', true), person('paula', 'aceptada')])).toHaveLength(1);
  });
});