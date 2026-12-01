import { getUi } from '@/lib/i18n';
import { SITE_NAME, SITE_NAME_FULL, SITE_URL } from '@/lib/site';

/** Site-wide metadata for one language's root layout. Each page sets its own title, canonical and alternates. */
export function rootMetadata(lang) {
  const ui = getUi(lang);
  const defaultTitle = lang === 'bn' ? `${SITE_NAME_FULL}: ব্যর্থ বাংলাদেশি স্টার্টআপের কেস স্টাডি` : `${SITE_NAME}: failed Bangladeshi startups as case studies`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: defaultTitle, template: `%s · ${SITE_NAME}` },
    description: ui.description,
    applicationName: SITE_NAME,
    // No site-wide canonical or OG url here: each page sets its own, so a page that forgets can't inherit "/".
    openGraph: { type: 'website', siteName: SITE_NAME, locale: lang === 'bn' ? 'bn_BD' : 'en_US' },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true },
  };
}

export const rootViewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f3ee' },
    { media: '(prefers-color-scheme: dark)', color: '#121311' },
  ],
};
