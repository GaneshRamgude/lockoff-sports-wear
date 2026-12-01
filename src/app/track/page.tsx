'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Circle } from 'lucide-react';

const LIFECYCLE = [
  'PLACED',
  'PAYMENT_VERIFIED',
  'COD_APPROVED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

function TrackContent() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get('order') || '');
  const [order, setOrder] = useState<{
    orderNumber: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalInr: number;
    shipment?: { awbCode: string | null; courierName: string | null; estimatedDelivery: string | null } | null;
  } | null>(null);
  const [error, setError] = useState('');

  const lookup = async (num: string) => {
    if (!num) return;
    setError('');
    const res = await fetch(`/api/orders/${encodeURIComponent(num)}?by=number`);
    if (!res.ok) {
      setOrder(null);
      setError('Order number not found.');
      return;
    }
    const data = await res.json();
    setOrder(data.order);
  };

  useEffect(() => {
    const initial = sp.get('order');
    if (initial) lookup(initial);
  }, [sp]);

  const currentIdx = order ? LIFECYCLE.indexOf(order.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">Live Fulfilment</p>
        <h1 className="font-display text-4xl uppercase mt-1">Track Your LOCKOFF Order</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(orderNumber);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          required
          placeholder="Enter Order Number (e.g. LCK-2026-XXXXXX)"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          className="flex-1 rounded-md bg-[#121212] border border-white/20 px-4 py-3 text-sm text-white font-mono"
        />
        <button type="submit" className="px-6 py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase">
          Track
        </button>
      </form>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {order && (
        <div className="rounded-2xl bg-[#121212] border border-white/15 p-6 space-y-6">
          <div className="flex flex-wrap justify-between gap-4 border-b border-white/10 pb-4 text-xs">
            <div>
              <p className="text-zinc-400">Order Number</p>
              <p className="font-mono font-bold text-base text-white">{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-zinc-400">Current Stage</p>
              <p className="font-bold text-base text-[#B6FF00]">{order.status}</p>
            </div>
            {order.shipment?.awbCode && (
              <div>
                <p className="text-zinc-400">Courier / AWB</p>
                <p className="font-mono text-white">{order.shipment.courierName} • {order.shipment.awbCode}</p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {LIFECYCLE.filter((s) => (order.paymentMethod === 'COD' ? s !== 'PAYMENT_VERIFIED' : s !== 'COD_APPROVED')).map(
              (stage) => {
                const idx = LIFECYCLE.indexOf(stage);
                const done = currentIdx >= idx && currentIdx !== -1;
                return (
                  <div key={stage} className="flex items-center gap-3 text-xs">
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#B6FF00] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-600 shrink-0" />
                    )}
                    <span className={done ? 'font-bold text-white' : 'text-zinc-500'}>
                      {stage.replace(/_/g, ' ')}
                    </span>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto p-10 text-sm text-zinc-400">Loading tracker...</div>}>
      <TrackContent />
    </Suspense>
  );
}
