import { ArchivePage, archiveMetadata } from '@/components/pages/ArchivePage';

export async function generateMetadata({ searchParams }) {
  return archiveMetadata('bn', searchParams);
}

export default function BanglaArchive({ searchParams }) {
  return <ArchivePage lang="bn" searchParams={searchParams} />;
}
