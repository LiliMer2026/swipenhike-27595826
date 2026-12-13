import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Guard the deployed policy source, not a client-side copy of permissions.
const sql = readFileSync('drizzle/migrations/0003_restrict_public_review_visibility.sql', 'utf8');
const using = sql.slice(sql.indexOf('USING ('), sql.indexOf('COMMENT ON POLICY'));

describe('Public review access policy', () => {
  it('removes unrestricted reads while retaining public access to eligible reviews', () => {
    expect(sql).toMatch(/ALTER POLICY reviews_read ON public\.reviews/);
    expect(sql).toMatch(/TO anon, authenticated/);
    expect(using).not.toMatch(/USING\s*\(\s*true\s*\)/i);
    expect(using).toMatch(/m\.id = reviews\.meetup_id/);
  });
  it('requires a completed meetup', () => {
    expect(using).toMatch(/AND m\.status = 'realizada'/);
  });
  it('excludes hidden meetups', () => {
    expect(using).toMatch(/AND NOT m\.hidden/);
  });
  it('excludes blocked authors, recipients and organizers', () => {
    expect(using).toContain('public.profile_visible(from_profile_id)');
    expect(using).toContain('AND public.profile_visible(to_profile_id)');
    expect(using).toContain('AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))');
  });
});
