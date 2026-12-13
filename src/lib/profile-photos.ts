export const PROFILE_PHOTO_LIMIT = 5 * 1024 * 1024;
export function profilePhotoError(file: { type: string; size: number }): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Elige una foto JPG, PNG o WebP.';
  if (file.size > PROFILE_PHOTO_LIMIT) return 'La foto debe pesar como máximo 5 MB.';
  return null;
}
export function ownsProfilePhoto(path: string, userId: string): boolean {
  return path.startsWith(`${userId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path);
}