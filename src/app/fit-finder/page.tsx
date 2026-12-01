'use client';

import React, { useState } from 'react';
import { Ruler } from 'lucide-react';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

export default function FitFinderPage() {
  const [heightCm, setHeightCm] = useState('172');
  const [weightKg, setWeightKg] = useState('68');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [fitPreference, setFitPreference] = useState('Athletic');
  const [activity, setActivity] = useState('ALL');
  const [result, setResult] = useState<{
    recommendedTopSize: string;
    recommendedBottomSize: string;
    fitNote: string;
    products: ProductCardData[];
  } | null>(null);

  const calculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/fit-finder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ heightCm, weightKg, chestCm, waistCm, fitPreference, activity }),
    });
    if (res.ok) setResult(await res.json());
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B6FF00]">
          <Ruler className="w-4 h-4" /> LOCKOFF Fit Finder
        </span>
        <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">Find Your Locked-In Size</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Based on our illustrative garment measurement charts (editable by Super Admin).
        </p>
      </div>

      <form onSubmit={calculate} className="rounded-2xl bg-[#121212] border border-white/15 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block text-zinc-300 mb-1">Height (cm)</label>
          <input type="number" required value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white" />
        </div>
        <div>
          <label className="block text-zinc-300 mb-1">Weight (kg)</label>
          <input type="number" required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white" />
        </div>
        <div>
          <label className="block text-zinc-300 mb-1">Fit Preference</label>
          <select value={fitPreference} onChange={(e) => setFitPreference(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white">
            <option value="Compression">Locked-In Compression</option>
            <option value="Athletic">Balanced Athletic</option>
            <option value="Relaxed">Relaxed Breathable</option>
          </select>
        </div>
        <div>
          <label className="block text-zinc-300 mb-1">Chest (cm, optional)</label>
          <input type="number" placeholder="e.g. 96" value={chestCm} onChange={(e) => setChestCm(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white" />
        </div>
        <div>
          <label className="block text-zinc-300 mb-1">Waist (cm, optional)</label>
          <input type="number" placeholder="e.g. 76" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white" />
        </div>
        <div>
          <label className="block text-zinc-300 mb-1">Primary Activity</label>
          <select value={activity} onChange={(e) => setActivity(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white">
            <option value="ALL">All Activities</option>
            <option value="GYM">Gym</option>
            <option value="RUNNING">Running</option>
            <option value="YOGA">Yoga</option>
            <option value="TRAINING">Functional Training</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <button type="submit" className="px-6 py-3 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase tracking-wider">
            Calculate Recommended Size
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-8">
          <div className="rounded-2xl bg-[#161616] border border-[#B6FF00]/40 p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div>
              <p className="text-xs text-zinc-400 uppercase">Recommended Top Size</p>
              <p className="font-display text-5xl text-[#FF5100]">{result.recommendedTopSize}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-400 uppercase">Recommended Bottom Size</p>
              <p className="font-display text-5xl text-[#B6FF00]">{result.recommendedBottomSize}</p>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{result.fitNote}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {result.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
