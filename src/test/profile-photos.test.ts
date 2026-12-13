import { describe, expect, it } from 'vitest';
import { ownsProfilePhoto, profilePhotoError, PROFILE_PHOTO_LIMIT } from '@/lib/profile-photos';
describe('Foto de perfil', () => {
  it('acepta las fotos compatibles y rechaza archivos que no son fotos', () => {
    expect(profilePhotoError({ type: 'image/png', size: 100 })).toBeNull();
    expect(profilePhotoError({ type: 'image/svg+xml', size: 100 })).not.toBeNull();
  });
  it('limita la foto a 5 MB', () => {
    expect(profilePhotoError({ type: 'image/jpeg', size: PROFILE_PHOTO_LIMIT })).toBeNull();
    expect(profilePhotoError({ type: 'image/jpeg', size: PROFILE_PHOTO_LIMIT + 1 })).not.toBeNull();
  });
  it('cada cuenta solo puede asociar su propia foto', () => {
    const owner = '11111111-1111-4111-8111-111111111111';
    const path = `${owner}/22222222-2222-4222-8222-222222222222.png`;
    expect(ownsProfilePhoto(path, owner)).toBe(true);
    expect(ownsProfilePhoto(path, '33333333-3333-4333-8333-333333333333')).toBe(false);
    expect(ownsProfilePhoto(`${owner}/../other.png`, owner)).toBe(false);
  });
});