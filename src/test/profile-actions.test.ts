import { describe, expect, it } from 'vitest';
import { canDeleteAccount } from '@/lib/profile-actions';

describe('Borrar cuenta', () => {
  it('no está disponible antes de crear el perfil', () => {
    expect(canDeleteAccount('cuenta', undefined)).toBe(false);
  });
  it('no está disponible sin sesión', () => {
    expect(canDeleteAccount(undefined, 'cuenta')).toBe(false);
  });
  it('está disponible únicamente con el perfil de la cuenta actual', () => {
    expect(canDeleteAccount('cuenta', 'cuenta')).toBe(true);
    expect(canDeleteAccount('cuenta', 'otra')).toBe(false);
  });
});
