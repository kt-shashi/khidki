import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { THEME_SCRIPT } from '@/components/theme';
import { site } from '@/lib/site';
import './globals.css';

/** Anek, drawn by Ek Type in Mumbai for ten Indian scripts and Latin. */
const anek = localFont({
  src: './fonts/anek-latin.woff2',
  variable: '--font-anek',
  weight: '100 800',
  display: 'swap',
});
/** The rupee sign and accented letters, fetched only by pages that show them. */
const anekExtended = localFont({
  src: './fonts/anek-latin-extended.woff2',
  variable: '--font-anek-extended',
  weight: '100 800',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+20B9, U+0100-017F' }],
});
/** Holds the letters of one word: खिड़की. */
const wordmark = localFont({
  src: './fonts/anek-devanagari-wordmark.woff2',
  variable: '--font-wordmark',
  weight: '100 800',
  preload: false,
  adjustFontFallback: false,
});

/** Pages without live data are still redrawn now and then, so the window light keeps the time everywhere. */
export const revalidate = 1800;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: India's openings, in one window`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: { siteName: site.name, type: 'website', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#121216' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${anek.variable} ${anekExtended.variable} ${wordmark.variable}`}
      suppressHydrationWarning
    >
      <body className="relative flex min-h-dvh flex-col overflow-x-clip font-sans">
        {/* Runs before the first paint, so a chosen theme never flashes the other one. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <a
          href="#content"
          className="sr-only z-10 rounded-md bg-ink px-4 py-2 text-wall focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="content" className="mx-auto w-full max-w-5xl grow px-5 sm:px-6">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
