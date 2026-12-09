import Link from 'next/link';
import { CONTACT_EMAIL, SITE_NAME, SITE_NAME_FULL } from '@/lib/site';

// English only for now, like /contact (it is not in isMirrored, so the header shows no language toggle).

const LAST_UPDATED = '2 December 2026';
const LAST_UPDATED_ISO = '2026-12-02';

// ── AdSense ────────────────────────────────────────────────────────────────────────────────────
// Set to false to hide the "Advertising" section (and its table-of-contents entry) while AdSense isn't live.
const SHOW_ADVERTISING_SECTION = true;

const DESCRIPTION = `How ${SITE_NAME_FULL} handles the little data it collects: contact and correction forms, Google Analytics, cookies, and how to ask us to delete your message.`;

export const metadata = {
  title: { absolute: `Privacy Policy | ${SITE_NAME_FULL}` },
  description: DESCRIPTION,
  alternates: { canonical: '/privacy-policy' },
  openGraph: { type: 'website', siteName: SITE_NAME_FULL, title: `Privacy Policy | ${SITE_NAME_FULL}`, description: DESCRIPTION, url: '/privacy-policy' },
  robots: { index: true, follow: true },
};

const h2 = 'font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-tight scroll-mt-28';

const SECTIONS = [
  ['who-we-are', 'Who we are'],
  ['what-we-collect', 'What we collect'],
  ['how-we-use-it', 'How we use it'],
  ['analytics-cookies', 'Analytics and cookies'],
  ...(SHOW_ADVERTISING_SECTION ? [['advertising', 'Advertising']] : []),
  ['third-parties', 'Third-party services'],
  ['retention', 'Keeping and deleting your data'],
  ['children', 'Children'],
  ['external-links', 'Links to other sites'],
  ['corrections', 'Corrections and takedown requests'],
  ['changes', 'Changes to this policy'],
  ['contact', 'Contact us'],
];

/** How to reach us. Falls back to the contact form while lib/site.js has no CONTACT_EMAIL. */
function ContactLine({ action = 'write to us' }) {
  if (CONTACT_EMAIL) {
    return (
      <>
        email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </>
    );
  }
  // TODO: set CONTACT_EMAIL in lib/site.js so this shows a real address instead of only the form.
  return (
    <>
      {action} through our <Link href="/contact">contact form</Link>
    </>
  );
}

function Section({ id, title, children }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={h2}>
        {title}
      </h2>
      <div className="prose mt-5">{children}</div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 sm:pt-20">
      <header className="max-w-4xl">
        <p className="label">Privacy</p>
        <h1 className="h-display mt-6 text-balance">Privacy Policy</h1>
        <p className="mt-6 label">
          Last updated <time dateTime={LAST_UPDATED_ISO}>{LAST_UPDATED}</time>
        </p>
      </header>

      <div className="mt-16 grid gap-16 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-labelledby="toc-title" className="lg:sticky lg:top-28 lg:self-start">
          <p id="toc-title" className="label mb-3">
            On this page
          </p>
          <ol className="grid gap-1 text-[0.95rem]">
            {SECTIONS.map(([id, title]) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-9 items-center text-muted hover:text-accent">
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[68ch] space-y-16">
          <p className="prose prose-lead !text-[1.3rem]">
            The short version: we collect very little. You can read the whole site without an account. We only get your name or email if you
            type them into a form, and we never sell your data.
          </p>

          <Section id="who-we-are" title="Who we are">
            <p>
              {SITE_NAME_FULL} is a free archive of failed Bangladeshi startups. Each one is written up as a business case study, built from
              public sources such as news reports, founder interviews and company announcements.
            </p>
            <p>In this policy, “we” and “us” means the people who run the site.</p>
          </Section>

          <Section id="what-we-collect" title="What we collect">
            <p>
              <strong>Things you choose to send us.</strong> The site has two forms:
            </p>
            <ul>
              <li>
                The <Link href="/contact">contact form</Link>, used to suggest a startup or send us a message. It asks for your name
                (optional), your email address (so we can reply), and your message.
              </li>
              <li>
                The “Spotted an error?” form at the end of each case study. It asks for your name (optional), your email address (optional),
                and the correction. It also records which case study you were reading.
              </li>
            </ul>
            <p>
              <strong>Things collected automatically.</strong> Like every website, our servers see your IP address when you visit. We use it
              briefly to stop spam and to count each case study view only once:
            </p>
            <ul>
              <li>to limit how many forms one address can send in an hour;</li>
              <li>to avoid counting the same reader twice when we tally views of a case study.</li>
            </ul>
            <p>
              These checks run in memory and are cleared within hours. We don’t save your IP address with your message, and we only store
              the total view count, not who viewed what. Google Analytics also collects usage data; see{' '}
              <a href="#analytics-cookies">Analytics and cookies</a>.
            </p>
            <p>
              <strong>What we don’t do.</strong> There are no user accounts, no sign-ups and no newsletters. We don’t sell, rent or trade your
              personal information.
            </p>
          </Section>

          <Section id="how-we-use-it" title="How we use it">
            <p>We use what you send us to:</p>
            <ul>
              <li>reply to your message;</li>
              <li>review your correction or startup suggestion and check it against sources;</li>
              <li>improve and update our case studies.</li>
            </ul>
            <p>We use analytics data to see which pages people read, so we know what to write and fix next.</p>
          </Section>

          <Section id="analytics-cookies" title="Analytics and cookies">
            <p>
              We use <strong>Google Analytics 4</strong> to understand how people use the site, for example which case studies are read most
              and where visitors come from. It sets cookies (named <code>_ga</code> and <code>_ga_…</code>) and collects information such as
              the pages you view, how long you stay, your approximate location, your device and browser, and the site that sent you here. We
              see this only as totals and trends, not as named people.
            </p>
            <p>
              You can read how Google uses this data at{' '}
              <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">
                How Google uses information from sites that use its services
              </a>
              . You can block it with your browser’s cookie settings or with the{' '}
              <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener noreferrer">
                Google Analytics opt-out add-on
              </a>
              .
            </p>
            <p>
              Apart from that, the site stores one small setting in your browser: whether you chose the light or dark theme. It stays on your
              device and is never sent to us.
            </p>
          </Section>

          {/* ── AdSense section: toggle with SHOW_ADVERTISING_SECTION at the top of this file. ── */}
          {SHOW_ADVERTISING_SECTION && (
            <Section id="advertising" title="Advertising">
              <p>We may show ads from Google AdSense to help cover the cost of running the site.</p>
              <ul>
                <li>
                  Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other
                  websites.
                </li>
                <li>
                  Google’s use of advertising cookies lets it and its partners serve ads to you based on your visits to this site and/or other
                  sites on the internet.
                </li>
                <li>
                  You can opt out of personalised advertising in{' '}
                  <a href="https://adssettings.google.com" rel="noopener noreferrer">
                    Google’s Ads Settings
                  </a>
                  . You can also opt out of some third-party vendors’ use of cookies for personalised advertising at{' '}
                  <a href="https://www.aboutads.info" rel="noopener noreferrer">
                    www.aboutads.info
                  </a>
                  .
                </li>
              </ul>
              <p>
                If you visit from the European Economic Area, the UK or Switzerland, you’ll be asked for your consent before personalised ads
                are shown.
              </p>
            </Section>
          )}

          <Section id="third-parties" title="Third-party services">
            <p>We rely on a few outside services to run the site. Each handles data only to provide its service to us:</p>
            <ul>
              <li>
                <strong>Vercel</strong> hosts the website. Like any host, it processes your IP address and basic request details to deliver
                pages.
              </li>
              <li>
                <strong>Our API host</strong> runs the server that receives form submissions, and <strong>MongoDB Atlas</strong> stores them.
              </li>
              <li>
                <strong>Cloudinary</strong> stores and delivers images such as company logos.
              </li>
              <li>
                <strong>Google Analytics</strong>, described above.
              </li>
            </ul>
            <p>
              Some logos and images in case studies load directly from the website where they were originally published. When they load,
              that website can see your IP address. We ask your browser not to tell them which page you were on.
            </p>
            <p>
              The share buttons for X, LinkedIn and Facebook are plain links. Nothing from those services loads until you click one.
            </p>
          </Section>

          <Section id="retention" title="Keeping and deleting your data">
            <p>
              We keep messages, suggestions and corrections for as long as they’re useful for replying to you or improving a case study.
            </p>
            <p>
              You can ask us to delete your message or submission at any time. Just <ContactLine action="ask" /> and tell us roughly when you
              sent it and the email address you used, if any. We’ll delete it and confirm.
            </p>
          </Section>

          <Section id="children" title="Children">
            <p>
              The site is not directed at children under 13, and we don’t knowingly collect their personal information. If you think a child
              has sent us their details, <ContactLine action="let us know" /> and we’ll delete them.
            </p>
          </Section>

          <Section id="external-links" title="Links to other sites">
            <p>
              Our case studies link to outside sources such as news articles, company pages and interviews. We don’t control those sites
              and we aren’t responsible for their privacy practices. Check their own policies when you visit them.
            </p>
          </Section>

          <Section id="corrections" title="Corrections and takedown requests">
            <p>
              If you or your company is featured in a case study and something is wrong or missing, tell us. The quickest way is the
              “Spotted an error?” form at the end of that case study. You can also use our <Link href="/contact">contact form</Link>.
            </p>
            <p>
              Every request is read and checked against sources. Read more about how we write and correct case studies on our{' '}
              <Link href="/about">About page</Link>.
            </p>
          </Section>

          <Section id="changes" title="Changes to this policy">
            <p>
              If we change how we handle your data, we’ll update this page and the “Last updated” date at the top. If a change is
              significant, we’ll make it clear on the site.
            </p>
          </Section>

          <Section id="contact" title="Contact us">
            <p>
              Questions about this policy or your data? Please <ContactLine />.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
