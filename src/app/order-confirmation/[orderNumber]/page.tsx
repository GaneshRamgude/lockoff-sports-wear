import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { CheckCircle2, FileText, Truck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, invoice: true, shipment: true },
  });

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase">Order Not Found</h1>
        <Link href="/shop" className="inline-block px-5 py-2.5 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase">
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="rounded-2xl bg-[#121212] border border-[#B6FF00]/40 p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-[#B6FF00]/15 border border-[#B6FF00] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9 text-[#B6FF00]" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">LOCK IN. STAND OUT.</p>
          <h1 className="font-display text-4xl uppercase mt-1">Order Confirmed!</h1>
          <p className="text-sm text-zinc-300 mt-1">
            Order <span className="font-mono font-bold text-white">{order.orderNumber}</span> • Status:{' '}
            <span className="text-[#B6FF00] font-bold">{order.status}</span>
          </p>
          {order.isTestOrder && (
            <span className="inline-block mt-2 px-3 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] font-semibold">
              Test Mode Order (No live charge)
            </span>
          )}
        </div>

        <div className="text-left rounded-xl bg-[#181818] border border-white/10 p-4 space-y-2 text-xs">
          {order.items.map((it) => (
            <div key={it.id} className="flex justify-between text-zinc-200">
              <span>{it.quantity}× {it.productName} ({it.size}, {it.colorName})</span>
              <span>₹{it.totalInr.toLocaleString('en-IN')}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold text-white pt-2 border-t border-white/10">
            <span>Total Paid / Payable</span>
            <span>₹{order.totalInr.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={`/track?order=${order.orderNumber}`}
            className="px-5 py-2.5 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase flex items-center gap-1.5"
          >
            <Truck className="w-4 h-4" /> Track Order
          </Link>
          <Link
            href={`/account/orders/${order.id}/invoice`}
            className="px-5 py-2.5 rounded-md border border-white/20 text-xs font-bold uppercase text-white flex items-center gap-1.5 hover:border-white"
          >
            <FileText className="w-4 h-4" /> View Tax Invoice
          </Link>
        </div>
      </div>
    </div>
  );
}
