import { NextResponse, type NextRequest } from 'next/server';
import { setFlash } from '@/lib/flash';
import { proxySecretHeader } from '@/lib/proxy-secret';
import { getToken } from '@/lib/session';
import { siteUrl } from '@/lib/site-url';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api/v1';

/** not in legacy (2026-11-29): `/app/children/:id/report`, the child's PDF report card for the parent. */
export async function GET(request: NextRequest, ctx: RouteContext<'/parent/children/[id]/report'>) {
  const { id } = await ctx.params;
  if (id === '.' || id === '..') return new NextResponse('Not Found', { status: 404 }); // security: one encoded API path segment, as the invoice download
  const back = siteUrl(`/app/children/${encodeURIComponent(id)}`, request.url);
  const token = await getToken();
  if (!token) return NextResponse.redirect(siteUrl('/login', request.url), 302);
  const res = await fetch(`${API_URL}/parent/children/${encodeURIComponent(id)}/report`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf', ...proxySecretHeader() },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    await setFlash(body?.message ?? 'The report card is not available right now.');
    return NextResponse.redirect(back, 302);
  }
  return new NextResponse(res.body, {
    headers: {
      'Content-Type': res.headers.get('Content-Type') ?? 'application/pdf',
      'Content-Disposition': res.headers.get('Content-Disposition') ?? 'attachment',
      'Cache-Control': 'private, no-store',
    },
  });
}
