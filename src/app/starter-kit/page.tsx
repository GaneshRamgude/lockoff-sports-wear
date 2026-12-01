'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Layers, ShoppingBag } from 'lucide-react';
import { ProductCardData } from '@/components/ProductCard';
import { useStorefront } from '@/components/StorefrontProvider';

export default function StarterKitPage() {
  const { addToCart, notify } = useStorefront();
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [activity, setActivity] = useState('ALL');
  const [budget, setBudget] = useState(4000);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
  }, []);

  const filtered = products.filter(
    (p) => (activity === 'ALL' || p.activity === activity) && p.sellingPriceInr <= budget
  );

  const selectedProducts = products.filter((p) => selectedIds.includes(p.id));
  const kitTotal = selectedProducts.reduce((s, p) => s + p.sellingPriceInr, 0);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addKitToBag = async () => {
    if (selectedProducts.length === 0) return;
    let added = 0;
    for (const p of selectedProducts) {
      const inStockVar = p.variants.find((v) => v.stock - v.reservedStock > 0);
      if (inStockVar) {
        const ok = await addToCart(inStockVar.id, 1);
        if (ok) added++;
      }
    }
    if (added === 0) {
      notify('Selected kit items currently have 0 confirmed stock. Stock can be added in Super Admin Inventory.', 'info');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#FF5100]">
          <Layers className="w-4 h-4" /> Starter Kit Builder
        </span>
        <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">Build Your Day-1 Kit</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Filter by workout activity, budget, and live stock availability.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="p-4 rounded-xl bg-[#121212] border border-white/10 flex flex-wrap items-center gap-4 text-xs">
            <div>
              <label className="block text-zinc-400 mb-1">Activity</label>
              <select value={activity} onChange={(e) => setActivity(e.target.value)} className="rounded bg-black border border-white/20 px-3 py-2 text-white">
                <option value="ALL">All Activities</option>
                <option value="GYM">Gym</option>
                <option value="RUNNING">Running</option>
                <option value="YOGA">Yoga</option>
                <option value="TRAINING">Functional Training</option>
                <option value="EVERYDAY">Everyday</option>
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-zinc-400 mb-1">Max Price Per Item: ₹{budget.toLocaleString('en-IN')}</label>
              <input
                type="range"
                min={999}
                max={6000}
                step={250}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-[#FF5100]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((p) => {
              const checked = selectedIds.includes(p.id);
              const totalStock = p.variants.reduce((s, v) => s + Math.max(0, v.stock - v.reservedStock), 0);
              return (
                <div
                  key={p.id}
                  onClick={() => toggle(p.id)}
                  className={`cursor-pointer p-4 rounded-2xl border transition flex gap-4 items-center ${
                    checked ? 'bg-[#FF5100]/15 border-[#FF5100]' : 'bg-[#121212] border-white/10 hover:border-white/30'
                  }`}
                >
                  <img src={p.images[0]?.url} alt={p.name} className="w-20 h-20 object-contain rounded bg-[#1E1E1E] p-2" />
                  <div className="flex-1">
                    <span className="text-[10px] font-bold uppercase text-[#B6FF00]">{p.collection.name}</span>
                    <h3 className="text-sm font-bold text-white">{p.name}</h3>
                    <p className="text-xs text-zinc-400">{p.activity} • {totalStock > 0 ? `${totalStock} in stock` : 'Out of stock'}</p>
                    <p className="text-sm font-bold text-[#FF5100] mt-1">₹{p.sellingPriceInr.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#121212] border border-white/15 p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold uppercase">Your Custom Kit ({selectedProducts.length})</h2>
          {selectedProducts.length === 0 ? (
            <p className="text-xs text-zinc-400">Select items on the left to assemble your kit.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {selectedProducts.map((p) => (
                <div key={p.id} className="flex justify-between">
                  <Link href={`/product/${p.slug}`} className="text-white hover:underline">{p.name}</Link>
                  <span>₹{p.sellingPriceInr.toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-white/10">
                <span>Kit Total</span>
                <span className="text-[#B6FF00]">₹{kitTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            disabled={selectedProducts.length === 0}
            onClick={addKitToBag}
            className="w-full py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <ShoppingBag className="w-4 h-4" /> Add Available Items to Bag
          </button>
        </div>
      </div>
    </div>
  );
}
