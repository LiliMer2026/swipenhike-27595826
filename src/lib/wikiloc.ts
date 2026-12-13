/** Trail id of a Wikiloc link (the number that ends its address), or null for any other link. */
export function wikilocTrailId(value: string | null | undefined) {
  if (!value) return null;
  let url: URL;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || !(url.hostname === 'wikiloc.com' || url.hostname.endsWith('.wikiloc.com'))) return null;
  const id = url.searchParams.get('id') ?? /-(\d{4,12})\/?$/.exec(url.pathname)?.[1] ?? '';
  return /^\d{4,12}$/.test(id) ? id : null;
}
/** Address of Wikiloc's own embeddable map for that trail. */
export function wikilocEmbedUrl(value: string | null | undefined) {
  const id = wikilocTrailId(value);
  return id ? `https://www.wikiloc.com/wikiloc/embedv2.do?id=${id}&elevation=off&images=off&maptype=H` : null;
}

/** An area search is not a trail and cannot use Wikiloc's trail embed. */
export function isWikilocAreaMap(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && (url.hostname === 'wikiloc.com' || url.hostname.endsWith('.wikiloc.com')) && url.pathname === '/wikiloc/map.do' && !wikilocTrailId(value);
  } catch { return false; }
}
