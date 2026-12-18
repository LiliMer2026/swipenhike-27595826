/** Browsers embedded in other apps, where Google refuses to sign people in. */
const EMBEDDED = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|LinkedInApp|Snapchat|Twitter|Pinterest|Line\/|MicroMessenger|; wv\)/i;

export function inAppBrowser(userAgent: string): boolean {
  return EMBEDDED.test(userAgent);
}
