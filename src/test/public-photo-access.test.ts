import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ read: vi.fn(), download: vi.fn(), bucket: vi.fn(), table: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock('@/lib/public-client.server', () => ({ publicClient: () => ({ from: mocks.table }) }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { storage: { from: mocks.bucket } } }));
import { Route as coverRoute } from '@/routes/api.public.meetup-image.$id';
import { Route as storyRoute } from '@/routes/api.public.story-image.$id';

type HandlerRoute = { server: { handlers: { GET: (input: { params: { id: string } }) => Promise<Response> } } };
const owner = '11111111-1111-4111-8111-111111111111';
const meetup = '22222222-2222-4222-8222-222222222222';
const photo = '33333333-3333-4333-8333-333333333333';
const cover = `${owner}/${photo}.jpg`;
const memory = `${owner}/${meetup}/${photo}.jpg`;
const get = (route: unknown, id = meetup) => (route as HandlerRoute).server.handlers.GET({ params: { id } });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.table.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: mocks.read }) }) });
  mocks.bucket.mockReturnValue({ download: mocks.download });
  mocks.download.mockResolvedValue({ data: { type: 'image/jpeg', stream: () => new Response('photo').body } });
});

describe('Public photo handlers authorize only an exact publication', () => {
  it('serves a publicly readable organizer cover without permitting arbitrary paths', async () => {
    mocks.read.mockResolvedValue({ data: { image_path: cover, organizer_id: owner } });
    const response = await get(coverRoute);
    expect(response.status).toBe(200);
    expect(mocks.bucket).toHaveBeenCalledWith('meetup-images');
    expect(mocks.download).toHaveBeenCalledWith(cover);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
  it('serves only the published author and meetup photo', async () => {
    mocks.read.mockResolvedValue({ data: { photo_path: memory, profile_id: owner, meetup_id: meetup } });
    expect((await get(storyRoute)).status).toBe(200);
    expect(mocks.bucket).toHaveBeenCalledWith('meetup-memories');
    expect(mocks.download).toHaveBeenCalledWith(memory);
  });
  it.each([coverRoute, storyRoute])('never downloads when anonymous publication access is denied or withdrawn', async (route) => {
    mocks.read.mockResolvedValue({ data: null });
    expect((await get(route)).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it('rejects a cover pointing into another account', async () => {
    mocks.read.mockResolvedValue({ data: { image_path: cover, organizer_id: meetup } });
    expect((await get(coverRoute)).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it('rejects a published story pointing into another plan or account', async () => {
    mocks.read.mockResolvedValue({ data: { photo_path: memory, profile_id: owner, meetup_id: photo } });
    expect((await get(storyRoute)).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it.each([coverRoute, storyRoute])('rejects a file path supplied instead of a publication identifier', async (route) => {
    expect((await get(route, memory)).status).toBe(404);
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.download).not.toHaveBeenCalled();
  });
});