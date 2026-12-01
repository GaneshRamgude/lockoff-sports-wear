import React from 'react';
import Link from 'next/link';
import { ArrowRight, Flame, Shield, MapPin, Sparkles, CheckCircle2, Play, Ruler } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getStorefrontContext } from '@/lib/storefront';
import { ProductCard } from '@/components/ProductCard';
import { ComingSoonGate } from '@/components/ComingSoonGate';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const ctx = await getStorefrontContext();

  if (ctx.business.storeMode === 'COMING_SOON') {
    return <ComingSoonGate business={ctx.business} />;
  }

  const [products, bundles, reviews, communityItems] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        collection: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
        _count: { select: { orderItems: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.bundle.findMany({ where: { active: true } }),
    prisma.review.findMany({
      where: { status: 'APPROVED' },
      include: { product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.communityItem.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
  ]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const bestsellers = [...products].sort((a, b) => b._count.orderItems - a._count.orderItems);
  const visibleSections = ctx.theme.sections.filter((s) => s.visible);

  return (
    <div className="bg-[#080808] text-white">
      {visibleSections.map((sec) => {
        switch (sec.id) {
          case 'hero':
            return (
              <section key={sec.id} className="relative overflow-hidden border-b border-white/10 bg-athletic-grid">
                <div className="absolute inset-0 bg-gradient-to-br from-[#FF5100]/15 via-transparent to-[#B6FF00]/10 pointer-events-none" />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
                  <div className="lg:col-span-7 space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-[#FF5100]">
                      <MapPin className="w-3.5 h-3.5" /> {ctx.theme.hero.eyebrow}
                    </div>
                    <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl uppercase leading-[0.95] tracking-tight">
                      {ctx.theme.hero.headline}
                    </h1>
                    <p className="text-base sm:text-lg text-zinc-300 max-w-2xl leading-relaxed">
                      {ctx.theme.hero.subheadline}
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <Link
                        href={ctx.theme.hero.primaryCtaHref}
                        className="px-6 py-3.5 rounded-md bg-[#FF5100] text-black text-xs sm:text-sm font-extrabold uppercase tracking-wider hover:opacity-90 transition inline-flex items-center gap-2"
                      >
                        {ctx.theme.hero.primaryCtaLabel} <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        href={ctx.theme.hero.secondaryCtaHref}
                        className="px-6 py-3.5 rounded-md border border-[#B6FF00] text-[#B6FF00] text-xs sm:text-sm font-extrabold uppercase tracking-wider hover:bg-[#B6FF00] hover:text-black transition"
                      >
                        {ctx.theme.hero.secondaryCtaLabel}
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-xl">
                      <div>
                        <p className="text-xs font-bold uppercase text-[#B6FF00]">01 • Born in Mumbai</p>
                        <p className="text-xs text-zinc-400 mt-1">Andheri West roots, built for the city&apos;s hustle.</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-[#FF5100]">02 • Accessible Premium</p>
                        <p className="text-xs text-zinc-400 mt-1">Performance wear from ₹799 to ₹5,999.</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-white">03 • Online-First</p>
                        <p className="text-xs text-zinc-400 mt-1">Community-led, shipped to every starter.</p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col items-center justify-center">
                    <div className="w-full max-w-md rounded-2xl bg-[#111111]/90 border border-white/15 p-8 shadow-2xl text-center space-y-6">
                      <img
                        src={ctx.business.logoUrl || '/assets/lockoff-logo.png'}
                        alt="LOCKOFF Original Brand Emblem"
                        className="w-64 mx-auto object-contain"
                      />
                      <div className="grid grid-cols-2 gap-3 text-left">
                        <div className="p-3 rounded-xl bg-[#1B1B1B] border border-white/10">
                          <img src="/assets/products/performance-tshirt.png" alt="Entry Ramp" className="h-20 mx-auto object-contain" />
                          <p className="text-[11px] font-bold text-[#FF5100] mt-2 uppercase">Entry Ramp</p>
                          <p className="text-xs text-zinc-300">From ₹999</p>
                        </div>
                        <div className="p-3 rounded-xl bg-[#1B1B1B] border border-white/10">
                          <img src="/assets/products/compression-top.png" alt="Upgrade" className="h-20 mx-auto object-contain" />
                          <p className="text-[11px] font-bold text-[#B6FF00] mt-2 uppercase">The Upgrade</p>
                          <p className="text-xs text-zinc-300">From ₹2,999</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );

          case 'collections':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">Two Collections, One Mindset</p>
                    <h2 className="font-display text-4xl sm:text-5xl uppercase mt-1">Choose Your Tier</h2>
                  </div>
                  <Link href="/shop" className="text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white underline">
                    View Full Catalogue →
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ctx.collections.map((col) => {
                    const isUpgrade = col.slug === 'upgrade';
                    return (
                      <Link
                        key={col.id}
                        href={`/shop?collection=${col.slug}`}
                        className="group rounded-2xl bg-[#131313] border border-white/10 p-7 hover:border-white/30 transition flex flex-col justify-between gap-6"
                      >
                        <div>
                          <span
                            className="inline-block px-3 py-1 rounded text-xs font-extrabold uppercase text-black"
                            style={{ backgroundColor: isUpgrade ? '#B6FF00' : '#FF5100' }}
                          >
                            {col.tierLabel} • ₹{col.priceMinInr.toLocaleString('en-IN')}–₹{col.priceMaxInr.toLocaleString('en-IN')}
                          </span>
                          <h3 className="font-display text-3xl uppercase mt-4 group-hover:translate-x-1 transition">
                            {col.name}
                          </h3>
                          <p className="text-sm font-semibold text-zinc-200 mt-1">{col.tagline}</p>
                          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{col.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs font-bold uppercase tracking-wider">
                          <span style={{ color: isUpgrade ? '#B6FF00' : '#FF5100' }}>Shop {col.name}</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case 'categories':
            return (
              <section key={sec.id} className="bg-[#101010] border-y border-white/10 py-14">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                  <h2 className="font-display text-3xl uppercase mb-6">Shop by Gender & Activity</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {[
                      { label: 'Men', href: '/shop?gender=MEN' },
                      { label: 'Women', href: '/shop?gender=WOMEN' },
                      { label: 'Gym', href: '/shop?activity=GYM' },
                      { label: 'Running', href: '/shop?activity=RUNNING' },
                      { label: 'Yoga', href: '/shop?activity=YOGA' },
                      { label: 'Training', href: '/shop?activity=TRAINING' },
                      { label: 'Everyday', href: '/shop?activity=EVERYDAY' },
                    ].map((tile) => (
                      <Link
                        key={tile.label}
                        href={tile.href}
                        className="p-4 rounded-xl bg-[#181818] border border-white/10 text-center text-xs font-bold uppercase tracking-wider hover:border-[#FF5100] hover:text-[#FF5100] transition"
                      >
                        {tile.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'featured':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#B6FF00]">
                      Initial Seeded Catalogue (Presentation p.9)
                    </p>
                    <h2 className="font-display text-4xl sm:text-5xl uppercase mt-1">
                      Featured Gear & Bestsellers
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Illustrative INR prices incl. GST. Unknown inventory starts at 0 until confirmed in Super Admin.
                    </p>
                  </div>
                  <Link href="/shop" className="text-xs font-bold uppercase tracking-wider text-[#FF5100] hover:underline">
                    Filter & Search All →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {bestsellers.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            );

          case 'shop_the_look':
            if (ctx.flags.shop_the_look === false || bundles.length === 0) return null;
            return (
              <section key={sec.id} className="bg-[#111111] border-y border-white/10 py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="mb-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">Outfit Bundles</p>
                    <h2 className="font-display text-4xl uppercase mt-1">Shop the Look</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {bundles.map((b) => {
                      let itemIds: string[] = [];
                      try {
                        itemIds = JSON.parse(b.itemsJson);
                      } catch {
                        itemIds = [];
                      }
                      const bundleProducts = itemIds.map((id) => productMap.get(id)).filter(Boolean);
                      return (
                        <div key={b.id} className="rounded-2xl bg-[#181818] border border-white/10 p-6 flex flex-col justify-between gap-5">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded bg-[#B6FF00] text-black text-[11px] font-bold uppercase">
                                Save {b.discountPercent}% Bundle
                              </span>
                              <Link href="/starter-kit" className="text-xs text-[#FF5100] font-semibold hover:underline">
                                Customize in Kit Builder →
                              </Link>
                            </div>
                            <h3 className="text-xl font-bold text-white mt-3">{b.title}</h3>
                            <p className="text-xs text-zinc-400 mt-1">{b.description}</p>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {bundleProducts.map(
                              (bp) =>
                                bp && (
                                  <Link
                                    key={bp.id}
                                    href={`/product/${bp.slug}`}
                                    className="p-2.5 rounded-xl bg-[#101010] border border-white/10 hover:border-white/30 text-center"
                                  >
                                    <img src={bp.images[0]?.url} alt={bp.name} className="h-16 mx-auto object-contain" />
                                    <p className="text-[11px] font-semibold text-white mt-2 truncate">{bp.name}</p>
                                    <p className="text-[11px] text-[#FF5100]">₹{bp.sellingPriceInr}</p>
                                  </Link>
                                )
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case 'why_lockoff':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#B6FF00]">Brand DNA</p>
                    <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none">
                      Loud About Effort. Quiet About Ego.
                    </h2>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      Every body, at every stage, on the way to a better version of itself. We make performance wear that looks premium, feels good, and is easy to start in.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {['Discipline', 'Ambition', 'Inclusivity', 'Quality', 'Community'].map((v) => (
                        <span key={v} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-semibold">
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        icon: <Flame className="w-5 h-5 text-[#FF5100]" />,
                        title: 'Built for Mumbai Realities',
                        text: 'Andheri West heat, humidity, and monsoon guide our breathable product direction (lab specs published only after verification).',
                      },
                      {
                        icon: <Shield className="w-5 h-5 text-[#B6FF00]" />,
                        title: 'Zero Fake Scarcity',
                        text: 'Real variant stock counts, genuine verified-buyer reviews only, and transparent GST-inclusive INR pricing.',
                      },
                      {
                        icon: <CheckCircle2 className="w-5 h-5 text-[#FF5100]" />,
                        title: 'No Intimidation on Day 1',
                        text: 'Entry Ramp essentials (₹799–₹1,999) give beginners confidence without overpriced athlete markups.',
                      },
                      {
                        icon: <Sparkles className="w-5 h-5 text-[#B6FF00]" />,
                        title: 'Core Range GST Aligned',
                        text: 'Core range planned around the ₹2,499 tier, backed by GST invoices and Indian PIN serviceability checks.',
                      },
                    ].map((card) => (
                      <div key={card.title} className="p-5 rounded-2xl bg-[#141414] border border-white/10 space-y-2">
                        {card.icon}
                        <h3 className="text-sm font-bold text-white">{card.title}</h3>
                        <p className="text-xs text-zinc-400 leading-relaxed">{card.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'fit_finder_banner':
            if (ctx.flags.fit_finder === false && ctx.flags.starter_kit === false) return null;
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
                <div className="rounded-2xl bg-gradient-to-r from-[#1A1A1A] via-[#121212] to-[#1D1D1D] border border-white/15 p-8 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B6FF00]">
                      <Ruler className="w-4 h-4" /> Smart Sizing & Kit Tools
                    </span>
                    <h2 className="font-display text-3xl sm:text-4xl uppercase">Find Your Locked-In Fit</h2>
                    <p className="text-sm text-zinc-300">
                      Not sure between M or L, or building your first gym rotation under ₹3,000? Use our Fit Finder and Starter Kit Builder powered by live catalogue charts.
                    </p>
                  </div>
                  <div className="flex flex-wrap md:justify-end gap-3">
                    {ctx.flags.fit_finder !== false && (
                      <Link href="/fit-finder" className="px-5 py-3 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase tracking-wider">
                        Launch Fit Finder
                      </Link>
                    )}
                    {ctx.flags.starter_kit !== false && (
                      <Link href="/starter-kit" className="px-5 py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-wider">
                        Starter Kit Builder
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            );

          case 'reviews':
            if (ctx.flags.reviews === false) return null;
            return (
              <section key={sec.id} className="bg-[#101010] border-y border-white/10 py-14">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">Genuine Feedback Only</p>
                      <h2 className="font-display text-3xl uppercase mt-1">Athlete Reviews</h2>
                    </div>
                  </div>
                  {reviews.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
                      No fabricated reviews here — genuine verified-buyer reviews appear automatically as early customers complete orders.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {reviews.map((r) => (
                        <div key={r.id} className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[#B6FF00]">{'★'.repeat(r.rating)}</span>
                            {r.verifiedPurchase && (
                              <span className="text-[10px] uppercase font-semibold text-emerald-400">Verified Buyer</span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-white">{r.title}</h3>
                          <p className="text-xs text-zinc-300">{r.body}</p>
                          <p className="text-[11px] text-zinc-500">— {r.authorName} on {r.product.name}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );

          case 'community':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#B6FF00]">Mumbai Movement</p>
                    <h2 className="font-display text-4xl uppercase mt-1">Community, Run Clubs & Reels</h2>
                  </div>
                  <Link href="/community" className="text-xs font-bold uppercase text-[#FF5100] hover:underline">
                    Explore Community →
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {communityItems.map((item) => (
                    <div key={item.id} className="rounded-2xl bg-[#141414] border border-white/10 overflow-hidden flex flex-col">
                      <div className="aspect-video bg-[#1E1E1E] relative flex items-center justify-center p-4">
                        <img
                          src={item.mediaUrl || '/assets/products/performance-tshirt.png'}
                          alt={item.title}
                          className="h-32 object-contain"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-black/80 text-[10px] font-bold uppercase text-[#B6FF00] flex items-center gap-1">
                          {item.type === 'REEL' && <Play className="w-3 h-3" />} {item.type}
                        </span>
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="text-base font-bold text-white">{item.title}</h3>
                          <p className="text-xs text-zinc-400 mt-1">{item.subtitle}</p>
                        </div>
                        {item.location && <p className="text-[11px] text-[#FF5100] mt-3 font-medium">{item.location}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
