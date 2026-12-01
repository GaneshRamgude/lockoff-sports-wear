'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStorefront } from './StorefrontProvider';

export function SiteHeader() {
  const { config, cart, user, wishlistIds, setCartOpen, setSearchOpen, setAiOpen } = useStorefront();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const isAdmin = user && user.role !== 'CUSTOMER';

  return (
    <header className="sticky top-0 z-50 bg-[#080808]/95 backdrop-blur-md border-b border-white/10 no-print">
      {/* Store Mode Indicator (Maintenance/Test or Coming Soon) */}
      {config.business.storeMode !== 'LIVE' && (
        <div className="bg-[#242424] text-zinc-200 text-[11px] px-4 py-1 flex items-center justify-between border-b border-white/10">
          <span>
            {config.business.storeMode === 'MAINTENANCE_TEST'
              ? 'TEST / PRE-LAUNCH MODE: Illustrative catalogue & test checkout active — no live card charges.'
              : 'COMING SOON MODE: Launch preview active.'}
          </span>
          <Link href="/admin/login" className="text-[#B6FF00] hover:underline font-medium">
            Super Admin CMS
          </Link>
        </div>
      )}

      {/* Announcement Bar */}
      {config.theme.announcement.enabled && (
        <Link
          href={config.theme.announcement.link || '/shop'}
          className="block text-center text-[11px] sm:text-xs font-bold tracking-wider uppercase py-2 px-4 text-black hover:opacity-95 transition"
          style={{ backgroundColor: config.theme.announcement.bgColor || '#FF5100' }}
        >
          {config.theme.announcement.text}
        </Link>
      )}

      {/* Main Nav Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-md text-white hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Original Presentation Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="LOCKOFF Home">
            <img
              src={config.business.logoUrl || '/assets/lockoff-logo.png'}
              alt="LOCKOFF Sportswear"
              style={{ height: `${Math.min(54, Math.max(32, config.theme.logo.heightPx || 44))}px` }}
              className="w-auto object-contain transition-transform duration-300 hover:scale-[1.03]"
            />
          </Link>
        </div>

        {/* Desktop Nav + Mega Menu */}
        <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-zinc-200">
          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <Link
              href="/shop"
              className="flex items-center gap-1 py-5 hover:text-[#FF5100] transition"
            >
              Shop <ChevronDown className="w-3.5 h-3.5" />
            </Link>

            {megaOpen && (
              <div className="absolute left-0 top-full w-[640px] rounded-b-2xl bg-[#111111] border border-white/15 shadow-2xl p-6 grid grid-cols-3 gap-6 z-50">
                <div>
                  <h4 className="text-[11px] text-zinc-400 mb-2.5">Collections</h4>
                  <ul className="space-y-2 text-sm normal-case font-medium">
                    <li>
                      <Link href="/shop?collection=entry-ramp" onClick={() => setMegaOpen(false)} className="block hover:text-[#FF5100]">
                        Entry Ramp <span className="block text-[11px] text-zinc-500">₹799–₹1,999</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/shop?collection=upgrade" onClick={() => setMegaOpen(false)} className="block hover:text-[#B6FF00]">
                        The Upgrade <span className="block text-[11px] text-zinc-500">₹2,499–₹5,999</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/shop" onClick={() => setMegaOpen(false)} className="block hover:text-white">
                        All Products & Drops
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="text-[11px] text-zinc-400 mb-2.5">By Gender & Activity</h4>
                  <ul className="space-y-1.5 text-sm normal-case font-normal text-zinc-300">
                    <li><Link href="/shop?gender=MEN" onClick={() => setMegaOpen(false)} className="hover:text-white">Men</Link></li>
                    <li><Link href="/shop?gender=WOMEN" onClick={() => setMegaOpen(false)} className="hover:text-white">Women</Link></li>
                    <li><Link href="/shop?activity=GYM" onClick={() => setMegaOpen(false)} className="hover:text-white">Gym & Lifting</Link></li>
                    <li><Link href="/shop?activity=RUNNING" onClick={() => setMegaOpen(false)} className="hover:text-white">Running</Link></li>
                    <li><Link href="/shop?activity=YOGA" onClick={() => setMegaOpen(false)} className="hover:text-white">Yoga & Studio</Link></li>
                    <li><Link href="/shop?activity=TRAINING" onClick={() => setMegaOpen(false)} className="hover:text-white">Functional Training</Link></li>
                    <li><Link href="/shop?activity=EVERYDAY" onClick={() => setMegaOpen(false)} className="hover:text-white">Everyday Wear</Link></li>
                  </ul>
                </div>

                <div className="rounded-xl bg-[#1A1A1A] p-4 border border-white/10 flex flex-col justify-between">
                  <img
                    src="/assets/products/training-jacket.png"
                    alt="Upgrade Collection"
                    className="w-24 h-24 object-contain mx-auto"
                  />
                  <div>
                    <p className="text-[11px] font-bold text-[#B6FF00] uppercase">Starter Kit Builder</p>
                    <p className="text-xs text-zinc-400 normal-case mt-0.5">Pair Entry Ramp & Upgrade essentials by budget.</p>
                    <Link
                      href="/starter-kit"
                      onClick={() => setMegaOpen(false)}
                      className="mt-2 inline-block text-xs font-bold text-white underline hover:text-[#FF5100]"
                    >
                      Build Your Kit →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link href="/shop?collection=entry-ramp" className="hover:text-[#FF5100] transition">
            Entry Ramp
          </Link>
          <Link href="/shop?collection=upgrade" className="hover:text-[#B6FF00] transition">
            Upgrade
          </Link>
          {config.flags.fit_finder !== false && (
            <Link href="/fit-finder" className="hover:text-white transition">Fit Finder</Link>
          )}
          {config.flags.starter_kit !== false && (
            <Link href="/starter-kit" className="hover:text-white transition">Starter Kit</Link>
          )}
          <Link href="/community" className="hover:text-white transition">Community</Link>
          <Link href="/about" className="hover:text-white transition">About</Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {config.flags.ai_assistant !== false && (
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              aria-label="Open LOCKOFF AI shopping assistant"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/5 border border-white/15 text-xs font-medium text-zinc-200 hover:border-[#B6FF00] hover:text-[#B6FF00] transition"
            >
              <Sparkles className="w-3.5 h-3.5" /> Fit AI
            </button>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            className="p-2 rounded-full text-zinc-200 hover:bg-white/10 hover:text-white transition"
          >
            <Search className="w-5 h-5" />
          </button>

          <Link
            href={isAdmin ? '/admin' : user ? '/account' : '/login'}
            aria-label={user ? 'Customer account' : 'Sign in'}
            className="p-2 rounded-full text-zinc-200 hover:bg-white/10 hover:text-white transition flex items-center gap-1.5"
          >
            {isAdmin ? <ShieldCheck className="w-5 h-5 text-[#B6FF00]" /> : <User className="w-5 h-5" />}
            {user && <span className="hidden xl:inline text-xs font-medium">{user.name.split(' ')[0]}</span>}
          </Link>

          <Link
            href="/account?tab=wishlist"
            aria-label="Wishlist"
            className="relative p-2 rounded-full text-zinc-200 hover:bg-white/10 hover:text-white transition"
          >
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF5100] text-black text-[10px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
            className="relative p-2 rounded-full text-zinc-200 hover:bg-white/10 hover:text-white transition"
          >
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#B6FF00] text-black text-[10px] font-bold flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0E0E0E] px-4 py-4 space-y-3 text-sm font-medium">
          <Link href="/shop" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-white">Shop All</Link>
          <Link href="/shop?collection=entry-ramp" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-[#FF5100]">Entry Ramp (₹799–₹1,999)</Link>
          <Link href="/shop?collection=upgrade" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-[#B6FF00]">The Upgrade (₹2,499–₹5,999)</Link>
          <Link href="/fit-finder" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">Fit Finder</Link>
          <Link href="/starter-kit" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">Starter Kit Builder</Link>
          <Link href="/community" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">Community & Reels</Link>
          <Link href="/blog" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">Fitness Blog</Link>
          <Link href="/track" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">Track Order</Link>
          <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-200">About LOCKOFF</Link>
          <Link href="/admin/login" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-zinc-400">Super Admin CMS</Link>
        </div>
      )}
    </header>
  );
}
