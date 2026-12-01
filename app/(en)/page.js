import { HomePage, homeMetadata } from '@/components/pages/HomePage';

export const revalidate = 3600;

export const metadata = homeMetadata('en');

export default function Home() {
  return <HomePage lang="en" />;
}
