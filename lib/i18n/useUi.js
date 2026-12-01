'use client';

import { usePathname } from 'next/navigation';
import { getUi, langFromPath } from './index';

/** For client components: the language of the current URL (/bn... is Bangla) and its dictionary. */
export function useUi() {
  const lang = langFromPath(usePathname());
  return { lang, ui: getUi(lang) };
}
