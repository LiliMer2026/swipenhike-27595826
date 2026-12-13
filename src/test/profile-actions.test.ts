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
import { shouldShowOnboarding } from '@/lib/profile-actions';
describe('Onboarding de bienvenida', () => {
  const fresh = { ready: true, userId: 'u1', hasProfile: false, seen: false };
  it('aparece una vez tras registrarse, antes de completar el perfil', () => {
    expect(shouldShowOnboarding(fresh)).toBe(true);
    expect(shouldShowOnboarding({ ...fresh, seen: true })).toBe(false);
    expect(shouldShowOnboarding({ ...fresh, hasProfile: true })).toBe(false);
  });
  it('no aparece sin sesión ni mientras se carga la sesión', () => {
    expect(shouldShowOnboarding({ ...fresh, userId: null })).toBe(false);
    expect(shouldShowOnboarding({ ...fresh, ready: false })).toBe(false);
  });
});
