import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { TAG_ALL } from '@/lib/api';
import { secretMatches } from '@/lib/revalidate.mjs';

export const dynamic = 'force-dynamic';

/**
 * On-demand ISR, called by bdgy-api after publish / unpublish / edit / delete.
 * Body: { secret, slug }. Refreshes the home page, the archive, the case study page, the sector pages and the sitemap.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  if (!secretMatches(body?.secret)) {
    return NextResponse.json({ ok: false, error: 'Invalid secret' }, { status: 401 });
  }

  const slug = typeof body.slug === 'string' && /^[a-z0-9-]{1,100}$/.test(body.slug) ? body.slug : null;

  // Data cache: every API fetch is tagged with TAG_ALL, so stats, lists, prev/next and the sitemap refresh too.
  revalidateTag(TAG_ALL);
  // Both languages: an unpublished case study must disappear from the Bangla pages too.
  const paths = ['/', '/case-studies', '/risk-checker', '/bn', '/bn/case-studies', slug && `/case-studies/${slug}`, slug && `/bn/case-studies/${slug}`].filter(Boolean);
  for (const p of paths) revalidatePath(p);
  // Any sector page: a case can gain or lose a sector, or take one over (or under) the page threshold.
  revalidatePath('/(en)/sectors/[slug]', 'page');
  revalidatePath('/sitemap.xml');

  return NextResponse.json({ ok: true, revalidated: paths, now: Date.now() });
}

export function GET() {
  return NextResponse.json({ ok: false, error: 'Use POST' }, { status: 405 });
}
