/** Original gallery photos are prepared locally; storage receives a compatible, smaller JPEG. */
export const GALLERY_PHOTO_LIMIT = 25 * 1024 * 1024;
export const PREPARED_PHOTO_LIMIT = 5 * 1024 * 1024;
export const GALLERY_PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.jpg,.jpeg,.png,.webp';
const heicType = (file: { type: string; name: string }) => /^image\/(heic|heif)(-sequence)?$/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
export function galleryPhotoError(file: { type: string; size: number; name: string }): string | null {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) && !heicType(file) && !(file.type === '' && /\.(jpe?g|png|webp)$/i.test(file.name))) return 'Elige una foto JPG, PNG, WebP, HEIC o HEIF.';
  if (file.size === 0) return 'La foto está vacía. Elige otra de tu galería.';
  if (file.size > GALLERY_PHOTO_LIMIT) return 'La foto supera los 25 MB. Elige otra de tu galería.';
  return null;
}
export function preparedPhotoDimensions(width: number, height: number) {
  const scale = Math.min(1, 2560 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
async function decodePhoto(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  try { image.src = url; await image.decode(); return image; }
  finally { URL.revokeObjectURL(url); }
}
export async function prepareGalleryPhoto(file: File): Promise<File> {
  const error = galleryPhotoError(file);
  if (error) throw new Error(error);
  let image: HTMLImageElement;
  try { image = await decodePhoto(file); }
  catch {
    if (!heicType(file)) throw new Error('No se pudo abrir esa foto. Prueba con otra de tu galería.');
    try {
      // Loaded only after a gallery selection and only when native HEIC decoding is unavailable.
      const { heicTo } = await import('heic-to/csp');
      const jpeg = await heicTo({ blob: file, type: 'image/jpeg', quality: .9 });
      image = await decodePhoto(jpeg);
    } catch { throw new Error('No se pudo convertir esta foto de iPhone. Prueba con otra foto o una copia JPG.'); }
  }
  const dimensions = preparedPhotoDimensions(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = dimensions.width; canvas.height = dimensions.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo preparar la foto. Inténtalo de nuevo.');
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  try {
    for (const quality of [.88, .75, .6, .45]) {
      const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (jpeg && jpeg.size <= PREPARED_PHOTO_LIMIT) return new File([jpeg], `${file.name.replace(/\.[^.]+$/, '') || 'foto'}.jpg`, { type: 'image/jpeg' });
    }
    throw new Error('No se pudo reducir esta foto. Prueba con otra de tu galería.');
  } finally { canvas.width = 0; canvas.height = 0; }
}
