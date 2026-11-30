/**
 * A stored file value as a link. Uploads are stored as full URLs (R2 or S3) or
 * signed `/files/...` links, and pass through unchanged.
 * not in legacy (2026-11-30): files from the legacy app (`/media/...`, `/cloud/...`) are not carried
 * over to the new app, so those values give null (shown as "no file": initials, no thumbnail).
 */
export function mediaUrlBrowser(path: string | null | undefined): string | null {
  if (!path || /^\/(media|cloud)\//.test(path)) return null;
  return path;
}
