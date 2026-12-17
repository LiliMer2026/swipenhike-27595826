import { describe, expect, it } from 'vitest';
import { profileSchema, paceWarning } from '@/lib/meetups';
import { compatibility } from '@/lib/community';
const base = { name: 'Ana', gender: 'mujer', bio: '', adult: true, terms: true };
describe('Datos deportivos opcionales y edad', () => {
  it('permite crear un perfil sin running ni trekking', () => {
    const p = profileSchema.parse(base);
    expect([p.pace, p.trek_pace, p.last_km, p.last_elevation, p.age]).toEqual([null, null, null, null, null]);
  });
  it('los campos vacíos no se convierten en cero o un nivel predeterminado', () => {
    const p = profileSchema.parse({ ...base, pace: '', trek_pace: '', last_km: '', last_elevation: '', age: '' });
    expect([p.pace, p.trek_pace, p.last_km, p.last_elevation, p.age]).toEqual([null, null, null, null, null]);
  });
  it('admite running sin trekking y trekking sin running', () => {
    expect(profileSchema.parse({ ...base, pace: '6.5' }).pace).toBe(6.5);
    expect(profileSchema.parse({ ...base, trek_pace: 'moderado' }).trek_pace).toBe('moderado');
  });
  it('valida la edad indicada y mantiene el requisito de mayoría de edad', () => {
    expect(profileSchema.parse({ ...base, age: '34' }).age).toBe(34);
    for (const age of [17, 121, 22.5, 'abc']) expect(profileSchema.safeParse({ ...base, age }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, adult: false }).success).toBe(false);
  });
  it('sigue validando los datos deportivos cuando se indican', () => {
    for (const values of [{ pace: 1 }, { pace: 16 }, { last_km: -1 }, { last_elevation: -1 }, { trek_pace: 'otro' }]) expect(profileSchema.safeParse({ ...base, ...values }).success).toBe(false);
    expect(profileSchema.parse({ ...base, last_km: '0', last_elevation: '0' }).last_km).toBe(0);
  });
  it('no inventa un aviso de ritmo ni compatibilidad sin datos deportivos', () => {
    const p = { pace: null, trek_pace: null, zone: 'Madrid' };
    expect(paceWarning({ sport: 'running', pace: 6, trek_pace: null }, p)).toBeNull();
    expect(paceWarning({ sport: 'trekking', pace: 6, trek_pace: 'rapido' }, p)).toBeNull();
    expect(compatibility(p, p).compatible).toBe(false);
  });
});
