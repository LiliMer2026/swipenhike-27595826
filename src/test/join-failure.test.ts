import { describe, expect, it } from 'vitest';
import { joinFailureMessage } from '@/lib/meetups';

describe('Motivo cuando no se puede enviar una solicitud', () => {
  it('avisa de que ya hay una solicitud activa para el plan', () => {
    expect(joinFailureMessage('No hay una solicitud retirada')).toBe('Ya enviaste una solicitud para este plan. Puedes verla en Mis planes.');
  });
  it('avisa de que el plan ya no admite solicitudes', () => {
    expect(joinFailureMessage('Quedada no disponible')).toBe('Este plan ya no admite solicitudes.');
  });
  it('pide revisar el perfil cuando no se cumplen los requisitos', () => {
    expect(joinFailureMessage('new row violates row-level security policy for table "requests"')).toContain('perfil');
  });
  it('no culpa al perfil ni a una solicitud previa cuando el motivo es desconocido', () => {
    const message = joinFailureMessage(undefined);
    expect(message).not.toContain('perfil');
    expect(message).not.toContain('Ya enviaste');
  });
});
