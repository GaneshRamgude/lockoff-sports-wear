'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export function ComingSoonGate({
  business,
}: {
  business: { brandName: string; tagline: string; brandMessage: string; logoUrl: string; officeAddress: string };
}) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, consentAccepted: true }),
    });
    if (res.ok) setDone(true);
  };

  return (
    <div className="min-h-[80vh] bg-[#080808] bg-athletic-grid flex items-center justify-center px-4 py-16">
      <div className="max-w-xl w-full rounded-2xl bg-[#121212] border border-white/15 p-8 sm:p-10 text-center space-y-6">
        <img src={business.logoUrl || '/assets/lockoff-logo.png'} alt={business.brandName} className="h-24 mx-auto object-contain" />
        <span className="inline-block px-3 py-1 rounded-full bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-widest">
          Coming Soon • {business.officeAddress}
        </span>
        <h1 className="font-display text-5xl uppercase">{business.tagline}</h1>
        <p className="text-sm text-zinc-300">{business.brandMessage}</p>

        {done ? (
          <p className="text-sm font-bold text-[#B6FF00]">You&apos;re on the early-access list!</p>
        ) : (
          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email for launch alert"
              className="flex-1 rounded-md bg-black border border-white/20 px-4 py-3 text-sm text-white"
            />
            <button type="submit" className="px-6 py-3 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase">
              Notify Me
            </button>
          </form>
        )}

        <Link href="/admin/login" className="inline-block text-xs text-zinc-400 underline hover:text-white">
          Owner Super Admin Login
        </Link>
      </div>
    </div>
  );
}
