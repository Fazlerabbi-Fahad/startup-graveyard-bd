import riskData from '@/data/risk-tags.json';
import { getAllPublishedSafe, REVALIDATE_SECONDS } from '@/lib/api';
import { filterPublished, validateRiskData } from '@/lib/riskChecker/match.mjs';
import { SITE_NAME, SITE_NAME_FULL } from '@/lib/site';
import { RiskChecker } from '@/components/riskChecker/RiskChecker';

// English only for now, like /contact (not in isMirrored, so no language toggle).

// Fail `next build` on bad data: every tag must be a real option and every risk theme must exist.
const problems = validateRiskData(riskData);
if (problems.length) {
  throw new Error(`data/risk-tags.json failed validation:\n- ${problems.join('\n- ')}`);
}

export const revalidate = 3600;

export const metadata = {
  title: 'Startup Idea Risk Checker',
  description: `Describe your startup idea in six questions and see which failed Bangladeshi startups in ${SITE_NAME} looked most like it, the risks they ran into, and what to ask yourself before launch.`,
  alternates: { canonical: '/risk-checker' },
  openGraph: { type: 'website', siteName: SITE_NAME_FULL, title: `Startup Idea Risk Checker · ${SITE_NAME_FULL}`, url: '/risk-checker' },
};

export default async function RiskCheckerPage() {
  // Same source as the sitemap and case-study pages: the API's list of published case studies.
  // Cached and revalidated like every other API call (hourly, and on demand when something is published).
  const published = await getAllPublishedSafe();
  const data = filterPublished(riskData, published.map((p) => p.slug));

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 sm:pt-20">
      <header className="max-w-4xl">
        <p className="label">Risk checker</p>
        <h1 className="h-display mt-6 text-balance">Check your idea against past failures</h1>
        <p className="mt-6 max-w-[62ch] font-serif text-xl leading-relaxed text-muted">
          Answer six quick questions about the startup you’re building. We’ll show you the failed Bangladeshi startups in this archive that
          looked most like it, the business risks they ran into, and the questions worth answering before you launch.
        </p>
      </header>
      <RiskChecker data={data} />
    </div>
  );
}
