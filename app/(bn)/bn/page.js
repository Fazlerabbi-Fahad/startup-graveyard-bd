import { HomePage, homeMetadata } from '@/components/pages/HomePage';

export const revalidate = 3600;

export const metadata = homeMetadata('bn');

export default function BanglaHome() {
  return <HomePage lang="bn" />;
}
