// Shared by the on-demand revalidation routes. No Next imports, so it runs under `node --test`.
import { timingSafeEqual } from 'node:crypto';

/** Constant-time check against REVALIDATE_SECRET. Always false when the variable isn't set. */
export function secretMatches(given) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /api/revalidate-risk-checker. Body: { secret }.
 * @param {Request} request
 * @param {(path: string) => void} revalidatePath
 */
export async function revalidateRiskChecker(request, revalidatePath) {
  const body = await request.json().catch(() => null);
  if (!secretMatches(body?.secret)) return Response.json({ ok: false, error: 'Invalid secret' }, { status: 401 });
  revalidatePath('/risk-checker');
  return Response.json({ ok: true, revalidated: ['/risk-checker'] });
}
