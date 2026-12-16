import { revalidatePath } from 'next/cache';
import { revalidateRiskChecker } from '@/lib/revalidate.mjs';

export const dynamic = 'force-dynamic';

/** Called by bdgy-api after the risk checker's questions, options or themes are saved in the admin. */
export const POST = (request) => revalidateRiskChecker(request, revalidatePath);
