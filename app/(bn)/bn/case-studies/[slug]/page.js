import { getAllPublishedSafe } from '@/lib/api';
import { CaseStudyView, caseStudyMetadata } from '@/components/pages/CaseStudyView';

export const revalidate = 3600;
export const dynamicParams = true; // newly published slugs render on first request, then cache

// Only published case studies are listed by the API, so drafts are never pre-rendered here either.
export async function generateStaticParams() {
  const all = await getAllPublishedSafe();
  return all.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return caseStudyMetadata('bn', slug);
}

export default async function BanglaCaseStudy({ params }) {
  const { slug } = await params;
  return <CaseStudyView lang="bn" slug={slug} />;
}
