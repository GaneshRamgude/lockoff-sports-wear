import type { Metadata } from 'next';
import './globals.css';
import { getStorefrontContext } from '@/lib/storefront';
import { StorefrontProvider } from '@/components/StorefrontProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { CartDrawer } from '@/components/CartDrawer';
import { SearchOverlay } from '@/components/SearchOverlay';
import { AiAssistantDrawer } from '@/components/AiAssistantDrawer';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getStorefrontContext();
  return {
    title: {
      default: `${ctx.business.brandName} — ${ctx.business.tagline}`,
      template: `%s | ${ctx.business.brandName}`,
    },
    description: ctx.business.brandMessage,
    icons: { icon: ctx.business.faviconUrl || '/assets/lockoff-logo.png' },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await getStorefrontContext();

  const headingFont =
    config.theme.typography.headingFont === 'Oswald'
      ? "'Oswald', Impact, sans-serif"
      : config.theme.typography.headingFont === 'Barlow Condensed'
        ? "'Barlow Condensed', Impact, sans-serif"
        : "'Anton', Impact, sans-serif";

  const bodyFont =
    config.theme.typography.bodyFont === 'Poppins'
      ? "'Poppins', system-ui, -apple-system, sans-serif"
      : "'Inter', system-ui, -apple-system, sans-serif";

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Oswald:wght@500;700&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={
          {
            '--font-heading': headingFont,
            '--font-body': bodyFont,
            '--lock-black': config.theme.colors.jetBlack,
            '--lock-orange': config.theme.colors.electricOrange,
            '--lock-lime': config.theme.colors.neonLime,
            '--lock-white': config.theme.colors.white,
            '--lock-charcoal': config.theme.colors.charcoal,
          } as React.CSSProperties
        }
        className="min-h-screen flex flex-col bg-[#080808] text-white antialiased"
      >
        <StorefrontProvider initialConfig={config}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <CartDrawer />
          <SearchOverlay />
          <AiAssistantDrawer />
        </StorefrontProvider>
      </body>
    </html>
  );
}
