import { getAllPublishedSafe } from '@/lib/api';
import { CaseStudyView, caseStudyMetadata } from '@/components/pages/CaseStudyView';

export const revalidate = 3600;
export const dynamicParams = true; // newly published slugs render on first request, then cache

export async function generateStaticParams() {
  const all = await getAllPublishedSafe();
  return all.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return caseStudyMetadata('en', slug);
}

export default async function Page({ params }) {
  const { slug } = await params;
  return <CaseStudyView lang="en" slug={slug} />;
}
