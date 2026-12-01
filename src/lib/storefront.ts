import { prisma } from './prisma';
import { parseThemeConfig } from './theme-defaults';

export async function getStorefrontContext() {
  const [business, theme, flags, collections, shipping] = await Promise.all([
    prisma.businessSetting.findUnique({ where: { id: 1 }, select: { brandName: true, tagline: true, brandMessage: true, legalBusinessName: true, officeAddress: true, supportEmail: true, whatsappNumber: true, businessHours: true, logoUrl: true, faviconUrl: true, storeMode: true } }),
    prisma.themeVersion.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { version: 'desc' } }),
    prisma.featureFlag.findMany({ select: { key: true, enabled: true } }),
    prisma.collection.findMany({ orderBy: { priceMinInr: 'asc' } }),
    prisma.paymentShippingSetting.findUnique({ where: { id: 1 }, select: { codEnabled: true, codFeeInr: true, freeShippingThresholdInr: true, standardShippingFeeInr: true } }),
  ]);
  return {
    business: business ?? { brandName: 'LOCKOFF Sportswear', tagline: 'LOCK IN. STAND OUT.', brandMessage: 'Unlock your potential. Lock in your progress.', legalBusinessName: 'LOCKOFF Sportswear (Pending Legal Registration)', officeAddress: 'Andheri West, Mumbai, Maharashtra', supportEmail: 'support@lockoff.in', whatsappNumber: null, businessHours: 'Mon–Sat, 10:00 AM – 7:00 PM IST', logoUrl: '/assets/lockoff-logo.png', faviconUrl: '/assets/lockoff-logo.png', storeMode: 'MAINTENANCE_TEST' },
    theme: parseThemeConfig(theme?.configJson),
    flags: Object.fromEntries(flags.map(f => [f.key, f.enabled])) as Record<string, boolean>,
    collections,
    shipping: shipping ?? { codEnabled: false, codFeeInr: 49, freeShippingThresholdInr: 1999, standardShippingFeeInr: 79 },
  };
}
export type StorefrontContextData = Awaited<ReturnType<typeof getStorefrontContext>>;
