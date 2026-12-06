/**
 * not in legacy (2026-12-06): Web Studio → Settings → SEO "Meta title suffix". Page titles end with the
 * brand (" · Bodhira.ai", " — <site name>"); a suffix replaces that ending. Titles that don't end with it
 * (the brand inside the sentence) are left alone. Empty suffix: unchanged.
 */
export function withTitleSuffix(title: string, siteName: string, suffix: string): string {
  const s = suffix.trim();
  if (!s) return title;
  const names = ['Bodhira.ai', siteName].filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const end = new RegExp(`\\s+[·—|-]\\s+(?:${names.join('|')})$`);
  return end.test(title) ? `${title.replace(end, '')} ${s}` : title;
}
