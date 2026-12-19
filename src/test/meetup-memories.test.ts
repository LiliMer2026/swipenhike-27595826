import { describe, expect, it } from 'vitest';
import { canAddMemory, canPublishMemory, ownsMemoryPath, personalAlbumMemories } from '@/lib/meetup-memories';
describe('Fotos de una quedada', () => {
  it('solo permite publicar el story elegido por su propietario', () => {
    expect(canPublishMemory({ profile_id: 'lili', is_story: true }, 'lili')).toBe(true);
    expect(canPublishMemory({ profile_id: 'lili', is_story: false }, 'lili')).toBe(false);
    expect(canPublishMemory({ profile_id: 'paula', is_story: true }, 'lili')).toBe(false);
  });
  it('permite recuerdos de una realizada a quien organiza o fue aceptado', () => {
    expect(canAddMemory('realizada', true, false)).toBe(true);
    expect(canAddMemory('realizada', false, true)).toBe(true);
    expect(canAddMemory('realizada', false, false)).toBe(false);
  });
  it('no permite recuerdos antes de realizarla ni de una cancelada', () => {
    expect(canAddMemory('activa', true, true)).toBe(false);
    expect(canAddMemory('cancelada', true, true)).toBe(false);
  });
  it('la foto debe pertenecer a la persona y a la quedada', () => {
    const user = '11111111-1111-4111-8111-111111111111';
    const plan = '22222222-2222-4222-8222-222222222222';
    const path = `${user}/${plan}/33333333-3333-4333-8333-333333333333.jpg`;
    expect(ownsMemoryPath(path, user, plan)).toBe(true);
    expect(ownsMemoryPath(path, plan, user)).toBe(false);
    expect(ownsMemoryPath(`${user}/${plan}/../foto.jpg`, user, plan)).toBe(false);
  });
});

describe("Álbum personal", () => {
  const photos = [{ profile_id: "lili", meetup_id: "past" }, { profile_id: "paula", meetup_id: "past" }, { profile_id: "lili", meetup_id: "upcoming" }];
  it("solo muestra fotos propias de quedadas realizadas", () => {
    expect(personalAlbumMemories(photos, ["past"], "lili")).toEqual([photos[0]]);
  });
  it("no muestra recuerdos sin sesión", () => {
    expect(personalAlbumMemories(photos, ["past"], undefined)).toEqual([]);
  });
});
