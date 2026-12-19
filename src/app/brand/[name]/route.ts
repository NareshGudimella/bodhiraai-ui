import { connection } from 'next/server';
import { getChrome } from '@/lib/site-api';
import { siteUrl } from '@/lib/site-url';

/** Each name's files in order: the first one replaced in Web Studio wins, else the first bundled copy. */
const FILES: Record<string, string[]> = {
  favicon: ['assets/img/favicon.png'],
  icon: ['assets/img/favicon-512.png', 'assets/img/favicon.png'],
  logo: ['assets/img/logo/bodhira-logo-light.png'],
};

/**
 * The current favicon, app icon and logo at fixed addresses (/brand/favicon, /brand/icon, /brand/logo),
 * for pages that can't read the CMS themselves: the dashboards, the static 404 page and /favicon.ico
 * (next.config.mjs). Redirects to the file replaced in Web Studio, or the bundled one when there is
 * none or the API is down.
 */
export async function GET(req: Request, { params }: RouteContext<'/brand/[name]'>) {
  await connection();
  const { name } = await params;
  const files = Object.hasOwn(FILES, name) ? FILES[name] : null;
  if (!files) return new Response('Not found', { status: 404 });
  const images = await getChrome()
    .then((c) => c.images)
    .catch(() => ({}) as Record<string, string>);
  const to = files.map((f) => images[f]).find(Boolean) ?? `/${files[0]}`;
  return new Response(null, {
    status: 302,
    headers: { Location: siteUrl(to, req.url).href, 'Cache-Control': 'public, max-age=300' },
  });
}
