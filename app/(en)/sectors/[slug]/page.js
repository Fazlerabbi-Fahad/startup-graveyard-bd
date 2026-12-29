import { getSectorHubs } from '@/lib/api';
import { SectorHubView, sectorHubMetadata } from '@/components/pages/SectorHubView';

export const revalidate = 3600;
export const dynamicParams = true; // a sector that reaches the threshold renders on first request, then caches

export async function generateStaticParams() {
  const hubs = await getSectorHubs();
  return hubs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return sectorHubMetadata(slug);
}

export default async function Page({ params }) {
  const { slug } = await params;
  return <SectorHubView slug={slug} />;
}
