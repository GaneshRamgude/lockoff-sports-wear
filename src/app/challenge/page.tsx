'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, CheckCircle2 } from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

export default function ChallengePage() {
  const { user, notify } = useStorefront();
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!user) return;
    fetch('/api/challenge')
      .then((r) => r.json())
      .then((d) => setCompletedDays((d.logs || []).map((l: { dayNumber: number }) => l.dayNumber)))
      .catch(() => {});
  }, [user]);

  const toggleDay = async (day: number) => {
    if (!user) {
      notify('Sign in to save your 30-day progress', 'info');
      return;
    }
    const res = await fetch('/api/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dayNumber: day, note }),
    });
    if (res.ok) {
      setCompletedDays((prev) => [...new Set([...prev, day])]);
      notify(`Day ${day} locked in!`, 'success');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B6FF00]">
            <Flame className="w-4 h-4" /> LOCK IN. STAND OUT.
          </span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">30-Day Consistency Challenge</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Progress over perfection. Check off each training, run, or mobility day to build momentum.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-[#141414] border border-[#B6FF00]/40 text-xs">
          Completed: <strong className="text-[#B6FF00]">{completedDays.length} / 30 days</strong>
        </div>
      </div>

      {!user && (
        <div className="p-4 rounded-xl bg-[#141414] border border-[#FF5100]/40 text-xs flex items-center justify-between">
          <span>Sign in to persist your 30-day workout log across devices.</span>
          <Link href="/login" className="px-4 py-2 rounded bg-[#FF5100] text-black font-bold uppercase">Sign In</Link>
        </div>
      )}

      <input
        type="text"
        placeholder="Optional workout note for your next check-in (e.g., 5K Versova run)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-lg bg-[#121212] border border-white/15 px-4 py-2.5 text-xs text-white"
      />

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
          const done = completedDays.includes(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              className={`p-4 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                done
                  ? 'bg-[#B6FF00]/20 border-[#B6FF00] text-[#B6FF00]'
                  : 'bg-[#121212] border-white/10 text-zinc-300 hover:border-[#FF5100]'
              }`}
            >
              <span className="text-[11px] uppercase font-bold">Day {day}</span>
              {done && <CheckCircle2 className="w-4 h-4" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
