import { NotFoundView, notFoundMetadata } from '@/components/pages/NotFoundView';

export const metadata = notFoundMetadata('bn');

export default function BanglaNotFound() {
  return <NotFoundView lang="bn" />;
}
