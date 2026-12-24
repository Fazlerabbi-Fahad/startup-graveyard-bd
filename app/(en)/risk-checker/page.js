import { getRiskCheckerData } from '@/lib/api';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_NAME_FULL } from '@/lib/site';
import { RiskChecker } from '@/components/riskChecker/RiskChecker';

// English only for now, like /contact (not in isMirrored, so no language toggle).

// Static, refreshed hourly and on demand (POST /api/revalidate-risk-checker, and /api/revalidate for case studies).
export const revalidate = 3600;

export const metadata = {
  title: 'Startup Idea Risk Checker',
  description: `Describe your startup idea in six questions and see which failed Bangladeshi startups in ${SITE_NAME} looked most like it, the risks they ran into, and what to ask yourself before launch.`,
  alternates: { canonical: '/risk-checker' },
  openGraph: { type: 'website', siteName: SITE_NAME_FULL, title: `Startup Idea Risk Checker · ${SITE_NAME_FULL}`, url: '/risk-checker', images: [DEFAULT_OG_IMAGE] },
};

export default async function RiskCheckerPage() {
  const data = await getRiskCheckerData();

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 sm:pt-20">
      <header className="max-w-4xl">
        <p className="label">Risk checker</p>
        <h1 className="mt-6 text-h1 text-balance">Check your idea against past failures</h1>
        <p className="mt-6 max-w-measure text-body text-muted">
          Answer six quick questions about the startup you’re building. We’ll show you the failed Bangladeshi startups in this archive that
          looked most like it, the business risks they ran into, and the questions worth answering before you launch.
        </p>
      </header>
      <RiskChecker data={data} />
    </div>
  );
}
