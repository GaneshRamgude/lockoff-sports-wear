'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useStorefront } from './StorefrontProvider';

interface SearchResultProduct {
  id: string;
  name: string;
  slug: string;
  sellingPriceInr: number;
  activity: string;
  collection: { name: string; accentHex: string };
  images: Array<{ url: string }>;
}

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStorefront();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setResults((data.products || []).slice(0, 6));
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-md flex items-start justify-center pt-16 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search LOCKOFF catalogue"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#121212] border border-white/15 p-5 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <Search className="w-5 h-5 text-[#FF5100]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Performance T-shirt, Leggings, Sports Bra, Compression, Running..."
            className="flex-1 bg-transparent text-white text-sm outline-none placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 rounded-full hover:bg-white/10 text-zinc-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 rounded-lg bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <p className="text-sm text-zinc-400 py-6 text-center">No matching products found.</p>
          ) : (
            results.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                onClick={() => setSearchOpen(false)}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition"
              >
                <img
                  src={p.images[0]?.url || '/assets/products/performance-tshirt.png'}
                  alt={p.name}
                  className="w-12 h-12 rounded-lg bg-[#202020] object-contain p-1.5"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">{p.name}</p>
                  <p className="text-xs text-zinc-400">{p.collection.name} • {p.activity}</p>
                </div>
                <span className="text-sm font-bold text-[#FF5100]">₹{p.sellingPriceInr.toLocaleString('en-IN')}</span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
