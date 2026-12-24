import { Noto_Sans_Bengali, Roboto } from 'next/font/google';
import { GoogleAnalytics } from '@next/third-parties/google';
import { ThemeProvider } from 'next-themes';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Motion } from '@/components/Motion';
import { getUi } from '@/lib/i18n';
import '@/app/globals.css';
import '@/app/bangla.css';

// Weights match --font-weight-* in globals.css. Italic is rare, so it is separate: 400 only, and fetched only when used.
// Both register as the family "Roboto", so --font-sans covers the italic too.
const roboto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-sans', display: 'swap' });
const robotoItalic = Roboto({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-sans-italic', display: 'swap', preload: false });
// Roboto has no Bangla letters. Only Bangla pages use this font: English pages have a few Bangla words (the language
// link, startup names), and for those the device's own Bangla font saves a 108 KB download.
const bnSans = Noto_Sans_Bengali({ subsets: ['bengali'], variable: '--font-bn-sans', display: 'swap', preload: false });

const fontVars = { en: [roboto, robotoItalic], bn: [roboto, robotoItalic, bnSans] };
const fontClasses = (lang) => (fontVars[lang] ?? fontVars.en).map((f) => f.variable).join(' ');

/**
 * The <html> document shared by both languages. Each language has its own root layout (app/(en) and app/(bn)/bn),
 * and both render this, so the `lang` attribute on <html> is correct in the server-rendered page itself.
 */
export function RootShell({ lang = 'en', children }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const ui = getUi(lang);
  return (
    <html lang={lang} className={fontClasses(lang)} suppressHydrationWarning>
      <meta name="google-site-verification" content="ibwLX6SJ_3qS3nymAwZvCwOQY8LdoDn4QB1_Wv6_YFg" />
      <body className="flex min-h-screen flex-col">
        <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
          <a
            href="#main"
            className="sr-only z-50 rounded bg-ink px-4 py-3 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            {ui.skipToContent}
          </a>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <Motion />
        </ThemeProvider>
      </body>
      {process.env.NODE_ENV === 'production' && gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  );
}
