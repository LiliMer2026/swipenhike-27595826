import { IMAGE_VARIANTS } from './image-variants';

/** How wide each kind of picture is drawn, so the browser fetches the lightest copy that still looks sharp. */
export const IMAGE_SIZES = {
  thumb: '80px',
  picker: '160px',
  tile: '(max-width: 760px) 33vw, 300px',
  third: '34vw',
  list: '(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 30vw',
  card: '(max-width: 760px) 92vw, 560px',
  story: '(max-width: 760px) 100vw, 430px',
  wide: '(max-width: 900px) 100vw, 900px',
  full: '100vw',
  // The backdrop is drawn blurred, so a copy narrower than the screen is enough.
  backdrop: '(max-width: 760px) 160px, 736px',
} as const;
export type ImageSize = keyof typeof IMAGE_SIZES;

/** Image attributes for a bundled photo; uploaded photos (no lighter copies) keep their own URL untouched. */
export function responsiveImage(url: string | undefined, size: ImageSize): { src: string | undefined; srcSet?: string; sizes?: string } {
  const variants = url ? IMAGE_VARIANTS[url] : undefined;
  if (!variants?.length) return { src: url };
  const small = size === 'thumb' || size === 'picker';
  const fallback = (small ? variants[0] : variants.find(([width]) => width >= 700) ?? variants[variants.length - 1]) ?? variants[0];
  return { src: fallback?.[1] ?? url, srcSet: variants.map(([width, href]) => `${href} ${width}w`).join(', '), sizes: IMAGE_SIZES[size] };
}
