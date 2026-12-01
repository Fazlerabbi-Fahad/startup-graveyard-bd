import { RootShell } from '@/components/RootShell';
import { rootMetadata, rootViewport } from '@/lib/rootMetadata';

export const metadata = rootMetadata('bn');
export const viewport = rootViewport;

// Root layout of everything under /bn: <html lang="bn"> in the server-rendered page.
export default function BanglaLayout({ children }) {
  return <RootShell lang="bn">{children}</RootShell>;
}
