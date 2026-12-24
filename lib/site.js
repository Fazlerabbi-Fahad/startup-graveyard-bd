// Working name. Change it here; everything (metadata, OG images, JSON-LD, footer) reads from this file.
export const SITE_NAME = 'Startup Graveyard';
// The name search engines should show for the site (home title, JSON-LD, og:site_name). SITE_NAME stays the short form.
export const SITE_NAME_FULL = 'Startup Graveyard Bangladesh';
export const SITE_TAGLINE = 'Learn from the Bangladeshi startups that didn’t make it.';
export const SITE_DESCRIPTION =
  'Startup Graveyard Bangladesh is an archive of failed Bangladeshi startups, each written as a business case study: what they built, what went wrong, and what founders can learn.';

// Optional: an address for startup suggestions. Leave empty to point people to the correction forms instead.
// TODO: add a real contact email. The Privacy Policy (/privacy-policy) uses it for deletion requests; while empty it
// points people to the /contact form instead.
export const CONTACT_EMAIL = 'info@fahadrabbi.com';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** Default share image (app/opengraph-image.js). A page that sets its own `openGraph` must list it: Next replaces the whole object. */
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` };

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
