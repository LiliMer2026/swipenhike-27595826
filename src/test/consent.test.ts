import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { canTrack, needsAnswer, readChoice, saveChoices } from '@/lib/consent';

describe('cookie preferences', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.assign(window, { consentAskEverywhere: true, gtag: vi.fn() });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
  });
  afterEach(() => vi.restoreAllMocks());
  it('does not allow analytics before an answer', async () => {
    expect(await needsAnswer(['analytics'])).toBe(true);
    expect(await canTrack('analytics')).toBe(false);
  });
  it('acceptance allows analytics and stores the answer', async () => {
    saveChoices({ analytics: 'granted' });
    expect(readChoice('analytics')).toBe('granted');
    expect(await canTrack('analytics')).toBe(true);
    expect(await needsAnswer(['analytics'])).toBe(false);
    expect(readChoice('advertising')).toBeNull();
  });
  it('rejecting after acceptance stops analytics', async () => {
    saveChoices({ analytics: 'granted' });
    saveChoices({ analytics: 'denied' });
    expect(await canTrack('analytics')).toBe(false);
    expect(await needsAnswer(['analytics'])).toBe(false);
  });
  it('a stale refusal asks again but never enables analytics', async () => {
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'denied', at: Date.now() - 184 * 86400000 }));
    expect(await needsAnswer(['analytics'])).toBe(true);
    expect(await canTrack('analytics')).toBe(false);
  });
  it('the browser privacy signal overrides acceptance', async () => {
    saveChoices({ analytics: 'granted' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
    expect(readChoice('analytics')).toBe('denied');
    expect(await canTrack('analytics')).toBe(false);
    expect(await needsAnswer(['analytics'])).toBe(false);
  });
});
