import { describe, expect, it } from 'vitest';
import { authReturnPath, safeAuthReturn } from '@/lib/auth-return';

describe('return after signing in', () => {
  it('keeps the selected plan and discovery filters', () => {
    expect(authReturnPath('/?sport=running&day=hoy', 'plan-1')).toBe('/?sport=running&day=hoy#plan=plan-1');
  });
  it('keeps the original page instead of sending everyone to the profile', () => {
    expect(authReturnPath('/mis-planes')).toBe('/mis-planes#resume');
  });
  it('rejects external destinations and auth loops', () => {
    for (const path of ['https://evil.test', '//evil.test', '/\\evil.test', '/auth?redirect=/auth', undefined]) expect(safeAuthReturn(path)).toBe('/');
  });
});