'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, Search } from 'lucide-react';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

function ShopContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductCardData[]>([]);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [collection, setCollection] = useState(searchParams.get('collection') || 'all');
  const [gender, setGender] = useState(searchParams.get('gender') || 'ALL');
  const [activity, setActivity] = useState(searchParams.get('activity') || 'ALL');
  const [size, setSize] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    setCollection(searchParams.get('collection') || 'all');
    setGender(searchParams.get('gender') || 'ALL');
    setActivity(searchParams.get('activity') || 'ALL');
    setQ(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (collection !== 'all') params.set('collection', collection);
      if (gender !== 'ALL') params.set('gender', gender);
      if (activity !== 'ALL') params.set('activity', activity);
      if (size) params.set('size', size);
      if (inStock) params.set('inStock', 'true');
      params.set('sort', sort);

      const res = await fetch(`/api/products?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
      setLoading(false);
    };
    load();
  }, [q, collection, gender, activity, size, inStock, sort]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('lockoff_recent') || '[]');
      if (Array.isArray(stored)) setRecentlyViewed(stored.slice(0, 3));
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">LOCKOFF Catalogue</p>
          <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">All Performance Wear</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Illustrative INR prices incl. GST. Filter by tier, gender, activity, size, and real stock availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search gear..."
              className="rounded-md bg-[#141414] border border-white/15 pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-[#FF5100]"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-5 p-5 rounded-2xl bg-[#121212] border border-white/10 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FF5100]" /> Filters
            </h2>
            <button
              type="button"
              onClick={() => {
                setQ('');
                setCollection('all');
                setGender('ALL');
                setActivity('ALL');
                setSize('');
                setInStock(false);
              }}
              className="text-[11px] text-zinc-400 hover:text-white underline"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-2">Collection</label>
            <div className="space-y-1.5 text-xs">
              {[
                { label: 'All Tiers', val: 'all' },
                { label: 'Entry Ramp (₹799–₹1,999)', val: 'entry-ramp' },
                { label: 'The Upgrade (₹2,499–₹5,999)', val: 'upgrade' },
              ].map((c) => (
                <button
                  key={c.val}
                  type="button"
                  onClick={() => setCollection(c.val)}
                  className={`w-full text-left px-3 py-2 rounded-md border ${
                    collection === c.val
                      ? 'border-[#FF5100] bg-[#FF5100]/15 text-white font-semibold'
                      : 'border-white/10 bg-black/40 text-zinc-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-2">Gender</label>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {['ALL', 'MEN', 'WOMEN'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`py-1.5 rounded border ${
                    gender === g ? 'border-[#B6FF00] text-[#B6FF00] font-bold' : 'border-white/10 text-zinc-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-2">Activity</label>
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              className="w-full rounded-md bg-black border border-white/15 px-3 py-2 text-xs text-white"
            >
              <option value="ALL">All Activities</option>
              <option value="GYM">Gym</option>
              <option value="RUNNING">Running</option>
              <option value="YOGA">Yoga</option>
              <option value="TRAINING">Functional Training</option>
              <option value="EVERYDAY">Everyday Wear</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-2">Size</label>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {['', 'XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz || 'ALL'}
                  type="button"
                  onClick={() => setSize(sz)}
                  className={`px-2.5 py-1 rounded border ${
                    size === sz ? 'border-[#FF5100] bg-[#FF5100] text-black font-bold' : 'border-white/15 text-zinc-300'
                  }`}
                >
                  {sz || 'Any'}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer pt-2 border-t border-white/10">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="accent-[#B6FF00]"
            />
            <span>In stock / Pre-order only</span>
          </label>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 rounded-xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121212] p-12 text-center space-y-3">
              <p className="text-base font-semibold text-white">No products match your current filters.</p>
              <p className="text-xs text-zinc-400">
                Note: Initial seeded variants start with 0 confirmed stock until updated in Super Admin Inventory.
              </p>
              <button
                type="button"
                onClick={() => {
                  setInStock(false);
                  setCollection('all');
                  setGender('ALL');
                  setActivity('ALL');
                  setSize('');
                }}
                className="px-4 py-2 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase"
              >
                Show All Seeded Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {recentlyViewed.length > 0 && (
            <div className="pt-8 border-t border-white/10">
              <h2 className="font-display text-2xl uppercase mb-4">Recently Viewed</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {recentlyViewed.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-10 text-sm text-zinc-400">Loading catalogue...</div>}>
      <ShopContent />
    </Suspense>
  );
}
