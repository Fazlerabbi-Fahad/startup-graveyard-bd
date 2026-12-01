import { Bricolage_Grotesque, JetBrains_Mono, Newsreader, Noto_Sans_Bengali, Noto_Serif_Bengali } from 'next/font/google';
import { GoogleAnalytics } from '@next/third-parties/google';
import { ThemeProvider } from 'next-themes';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Motion } from '@/components/Motion';
import { getUi } from '@/lib/i18n';
import '@/app/globals.css';
import '@/app/bangla.css';

const bricolage = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-bricolage', display: 'swap' });
const newsreader = Newsreader({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], variable: '--font-newsreader', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });
// Bengali fonts: only downloaded when Bangla glyphs actually appear (unicode-range), so no preload.
const bnSerif = Noto_Serif_Bengali({ subsets: ['bengali'], variable: '--font-bn-serif', display: 'swap', preload: false });
const bnSans = Noto_Sans_Bengali({ subsets: ['bengali'], variable: '--font-bn-sans', display: 'swap', preload: false });

const fontVars = [bricolage, newsreader, jetbrains, bnSerif, bnSans].map((f) => f.variable).join(' ');

/**
 * The <html> document shared by both languages. Each language has its own root layout (app/(en) and app/(bn)/bn),
 * and both render this, so the `lang` attribute on <html> is correct in the server-rendered page itself.
 */
export function RootShell({ lang = 'en', children }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const ui = getUi(lang);
  return (
    <html lang={lang} className={fontVars} suppressHydrationWarning>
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
