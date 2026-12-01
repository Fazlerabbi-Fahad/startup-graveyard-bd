import { notFound } from 'next/navigation';

// Any /bn/... URL that matches no Bangla page: show the Bangla 404 (inside the Bangla layout, with <html lang="bn">)
// instead of falling through to the English global 404. Real pages are matched first, so this never hides them.
export default function UnknownBanglaPage() {
  notFound();
}
