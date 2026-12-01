'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useStorefront } from './StorefrontProvider';

export function SiteFooter() {
  const { config, notify } = useStorefront();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      notify('Please tick the marketing consent checkbox to subscribe.', 'error');
      return;
    }
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, consentAccepted: true }),
    });
    const data = await res.json();
    if (res.ok) {
      setEmail('');
      notify('Subscribed to LOCKOFF drop alerts!', 'success');
    } else {
      notify(data.error || 'Subscription failed', 'error');
    }
  };

  return (
    <footer className="bg-[#080808] border-t border-white/10 pt-14 pb-8 text-zinc-300 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand Block */}
        <div className="space-y-4">
          <img
            src={config.business.logoUrl || '/assets/lockoff-logo.png'}
            alt={config.business.brandName}
            className="h-14 w-auto object-contain"
          />
          <p className="text-xs font-bold tracking-widest uppercase text-[#FF5100]">
            {config.business.tagline}
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {config.business.brandMessage} Born in {config.business.officeAddress}.
          </p>
          <p className="text-[11px] text-zinc-500">
            Support: {config.business.supportEmail}
            <br />
            Hours: {config.business.businessHours}
          </p>
        </div>

        {/* Shop Links */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Collections & Tools</h3>
          <ul className="space-y-2 text-xs">
            <li><Link href="/shop?collection=entry-ramp" className="hover:text-[#FF5100]">Entry Ramp (₹799–₹1,999)</Link></li>
            <li><Link href="/shop?collection=upgrade" className="hover:text-[#B6FF00]">The Upgrade (₹2,499–₹5,999)</Link></li>
            <li><Link href="/fit-finder" className="hover:text-white">Interactive Fit Finder</Link></li>
            <li><Link href="/starter-kit" className="hover:text-white">Starter Kit Builder</Link></li>
            <li><Link href="/challenge" className="hover:text-white">30-Day Consistency Challenge</Link></li>
            <li><Link href="/community" className="hover:text-white">Community, Run Clubs & Reels</Link></li>
            <li><Link href="/blog" className="hover:text-white">Fitness Blog</Link></li>
          </ul>
        </div>

        {/* Policies & Support */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Policies & Support</h3>
          <ul className="space-y-2 text-xs">
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/track" className="hover:text-white">Track Order</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact & Grievance</Link></li>
            <li><Link href="/policies/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
            <li><Link href="/policies/returns-exchanges" className="hover:text-white">Returns & Exchanges</Link></li>
            <li><Link href="/policies/refunds-cancellations" className="hover:text-white">Refunds & Cancellations</Link></li>
            <li><Link href="/policies/privacy-policy" className="hover:text-white">Privacy & Terms</Link></li>
          </ul>
        </div>

        {/* Consented Newsletter */}
        {config.flags.newsletter !== false && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Lock In Launch Updates
            </h3>
            <p className="text-xs text-zinc-400 mb-3">
              Early access to Upgrade limited drops, restock alerts, and Andheri West community runs.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-md bg-[#161616] border border-white/15 px-3 py-2 text-xs text-white outline-none focus:border-[#FF5100]"
              />
              <label className="flex items-start gap-2 text-[11px] text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#FF5100]"
                />
                <span>I consent to receive LOCKOFF email updates (v1.0). Unsubscribe anytime.</span>
              </label>
              <button
                type="submit"
                className="w-full py-2 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase tracking-wider hover:opacity-90"
              >
                Subscribe
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-500">
        <p>
          © {new Date().getFullYear()} {config.business.legalBusinessName}. All rights reserved.
        </p>
        <p>
          Illustrative INR prices incl. GST • Specs & legal policies editable in{' '}
          <Link href="/admin/login" className="text-zinc-300 underline hover:text-[#B6FF00]">
            Super Admin CMS
          </Link>
        </p>
      </div>
    </footer>
  );
}
