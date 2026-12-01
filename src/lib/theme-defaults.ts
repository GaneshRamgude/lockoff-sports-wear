export type ThemeConfig = {
  colors: { jetBlack: string; charcoal: string; electricOrange: string; neonLime: string; white: string };
  typography: { headingFont: 'Anton' | 'Oswald' | 'Barlow Condensed'; bodyFont: 'Inter' | 'Poppins' };
  announcement: { text: string; enabled: boolean; visible: boolean };
  hero: { eyebrow: string; headline: string; subheadline: string; primaryCtaHref: string; primaryCtaLabel: string; secondaryCtaHref: string; secondaryCtaLabel: string };
  sections: { id: string; label: string; visible: boolean }[];
};
export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  colors: { jetBlack: '#080808', charcoal: '#242424', electricOrange: '#FF5100', neonLime: '#B6FF00', white: '#FFFFFF' },
  typography: { headingFont: 'Anton', bodyFont: 'Inter' },
  announcement: { text: 'Discover Lockoff Sportswear', enabled: true, visible: true },
  hero: { eyebrow: 'Born in Mumbai', headline: 'LOCKOFF SPORTSWEAR', subheadline: 'Performance sportswear for every move.', primaryCtaHref: '/shop', primaryCtaLabel: 'Shop Now', secondaryCtaHref: '/fit-finder', secondaryCtaLabel: 'Find Your Fit' },
  sections: ['hero','collections','categories','featured','shop_the_look','why_lockoff','fit_finder_banner','reviews','community'].map(id => ({ id, label: id.replace(/_/g, ' '), visible: true })),
};
export function parseThemeConfig(raw: string | null | undefined): ThemeConfig {
  const d = DEFAULT_THEME_CONFIG;
  try {
    const v = JSON.parse(raw || '{}');
    const colors = { ...d.colors };
    for (const key of Object.keys(colors) as (keyof typeof colors)[]) {
      if (typeof v.colors?.[key] === 'string' && /^#[0-9a-f]{6}$/i.test(v.colors[key])) colors[key] = v.colors[key];
    }
    const hero = { ...d.hero };
    for (const key of Object.keys(hero) as (keyof typeof hero)[]) {
      const value = v.hero?.[key];
      if (typeof value === 'string' && (!key.endsWith('Href') || /^\/(?![\/\\])/.test(value))) hero[key] = value;
    }
    const sections = Array.isArray(v.sections) ? v.sections.filter((s: any) => s && d.sections.some(x => x.id === s.id) && typeof s.label === 'string' && typeof s.visible === 'boolean') : d.sections;
    return { colors, hero, sections, typography: {
      headingFont: ['Anton','Oswald','Barlow Condensed'].includes(v.typography?.headingFont) ? v.typography.headingFont : d.typography.headingFont,
      bodyFont: ['Inter','Poppins'].includes(v.typography?.bodyFont) ? v.typography.bodyFont : d.typography.bodyFont,
    }, announcement: { text: typeof v.announcement?.text === 'string' ? v.announcement.text : d.announcement.text, enabled: v.announcement?.enabled !== false, visible: v.announcement?.visible !== false } };
  } catch { return d; }
}
