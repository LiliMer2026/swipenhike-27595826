/** Return destinations must stay within this app, never on an external site. */
export function safeAuthReturn(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\s]/.test(value)) return '/';
  const url = new URL(value, 'https://app.invalid');
  if (url.origin !== 'https://app.invalid' || url.pathname === '/auth') return '/';
  return `${url.pathname}${url.search}${url.hash}`;
}

export function authReturnPath(href: string, meetupId?: string): string {
  const url = new URL(safeAuthReturn(href), 'https://app.invalid');
  if (meetupId) url.hash = new URLSearchParams({ plan: meetupId }).toString();
  else if (!url.hash) url.hash = 'resume';
  return `${url.pathname}${url.search}${url.hash}`;
}