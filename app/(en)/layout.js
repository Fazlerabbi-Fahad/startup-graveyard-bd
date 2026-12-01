import { RootShell } from '@/components/RootShell';
import { rootMetadata, rootViewport } from '@/lib/rootMetadata';

export const metadata = rootMetadata('en');
export const viewport = rootViewport;

// Root layout of the English site: <html lang="en">.
export default function EnglishLayout({ children }) {
  return <RootShell lang="en">{children}</RootShell>;
}
