import { AboutView, aboutMetadata } from '@/components/pages/AboutView';

export const metadata = aboutMetadata('bn');

export default function BanglaAbout() {
  return <AboutView lang="bn" />;
}
