import { RootShell } from '@/components/RootShell';
import { NotFoundView, notFoundMetadata } from '@/components/pages/NotFoundView';
import { rootViewport } from '@/lib/rootMetadata';
import { SITE_URL } from '@/lib/site';

// With two root layouts there is no single layout above a URL that matches no page at all (for example /nope),
// so this renders its own document, in English, instead of the plain built-in 404.
export const metadata = { ...notFoundMetadata('en'), metadataBase: new URL(SITE_URL) };
export const viewport = rootViewport;

export default function GlobalNotFound() {
  return (
    <RootShell lang="en">
      <NotFoundView lang="en" />
    </RootShell>
  );
}
