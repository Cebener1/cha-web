import type { Metadata, Viewport } from 'next';
import { Poppins, Inter } from 'next/font/google';
import './globals.css';
import { getSettings } from '@/lib/content';
import { getSiteUrl } from '@/lib/utils';
import { DEFAULT_OG_IMAGE } from '@/lib/images';
import { ThemeScript } from '@/components/theme/ThemeScript';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = settings.seo_title || `${settings.school_name} | Oye-Ekiti, Ekiti State`;
  const description =
    settings.seo_description ||
    'Creative Hands Academy is a caring learning community in Oye-Ekiti, Ekiti State, Nigeria.';
  const siteUrl = getSiteUrl();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${settings.school_name}`,
    },
    description,
    applicationName: settings.school_name,
    keywords: [
      'Creative Hands Academy',
      'Creative Hands Academy Oye-Ekiti',
      'Schools in Oye-Ekiti',
      'Private School in Ekiti State',
      'Boarding School in Oye-Ekiti',
      'Creative Hands Academy Ekiti',
    ],
    openGraph: {
      type: 'website',
      locale: 'en_NG',
      url: siteUrl,
      siteName: settings.school_name,
      title,
      description,
      images: [{ url: settings.og_image_url || DEFAULT_OG_IMAGE, alt: settings.school_name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [settings.og_image_url || DEFAULT_OG_IMAGE],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#12308F',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${poppins.variable} ${inter.variable}`}>
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
