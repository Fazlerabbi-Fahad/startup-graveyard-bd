'use client';

import { ErrorView } from '@/components/pages/ErrorView';

export default function Error({ reset }) {
  return <ErrorView lang="en" reset={reset} />;
}
