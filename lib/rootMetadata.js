import { getUi } from '@/lib/i18n';
import { DEFAULT_OG_IMAGE, SITE_NAME_FULL, SITE_URL } from '@/lib/site';

/** Site-wide metadata for one language's root layout. Each page sets its own title, canonical and alternates. */
export function rootMetadata(lang) {
  const ui = getUi(lang);
  const defaultTitle = lang === 'bn' ? `${SITE_NAME_FULL}: ব্যর্থ বাংলাদেশি স্টার্টআপের কেস স্টাডি` : `${SITE_NAME_FULL}: failed Bangladeshi startups as case studies`;
  // Every page names the site the same way (titles, application-name, og:site_name, WebSite JSON-LD), so Google
  // has one consistent site name to show instead of falling back to the domain.
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: defaultTitle, template: `%s · ${SITE_NAME_FULL}` },
    description: ui.description,
    applicationName: SITE_NAME_FULL,
    // No site-wide canonical or OG url here: each page sets its own, so a page that forgets can't inherit "/".
    openGraph: { type: 'website', siteName: SITE_NAME_FULL, locale: lang === 'bn' ? 'bn_BD' : 'en_US', images: [DEFAULT_OG_IMAGE] },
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
