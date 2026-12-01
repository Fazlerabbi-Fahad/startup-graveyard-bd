import { ArchivePage, archiveMetadata } from '@/components/pages/ArchivePage';

export async function generateMetadata({ searchParams }) {
  return archiveMetadata('en', searchParams);
}

export default function Page({ searchParams }) {
  return <ArchivePage lang="en" searchParams={searchParams} />;
}
