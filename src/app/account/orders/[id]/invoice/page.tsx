import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { PrintInvoiceButton } from '@/components/PrintInvoiceButton';

export const dynamic = 'force-dynamic';

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const [order, business] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: { items: true, invoice: true },
    }),
    prisma.businessSetting.findUnique({ where: { id: 1 } }),
  ]);

  if (!order) notFound();
  if (order.userId && (!user || (user.id !== order.userId && user.role === 'CUSTOMER'))) {
    notFound();
  }

  let shipAddr: Record<string, string> = {};
  try {
    shipAddr = JSON.parse(order.shippingAddressSnapshotJson);
  } catch {
    shipAddr = {};
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white text-black rounded-2xl p-8 shadow-xl space-y-6">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-6">
          <div className="space-y-2">
            <div className="inline-block bg-[#080808] px-4 py-2 rounded-lg">
              <img src={business?.invoiceLogoUrl || '/assets/lockoff-logo.png'} alt="LOCKOFF" className="h-10 object-contain" />
            </div>
            <p className="text-xs font-bold">{business?.legalBusinessName || 'LOCKOFF Sportswear'}</p>
            <p className="text-xs text-zinc-600">{business?.officeAddress}</p>
            {business?.gstin && <p className="text-xs text-zinc-600">Seller GSTIN: {business.gstin}</p>}
          </div>
          <div className="text-right text-xs space-y-1">
            <h1 className="text-xl font-extrabold uppercase">Tax Invoice</h1>
            <p><strong>Invoice #:</strong> {order.invoice?.invoiceNumber || order.orderNumber}</p>
            <p><strong>Order #:</strong> {order.orderNumber}</p>
            <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
            {order.isTestOrder && (
              <span className="inline-block px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded">
                TEST MODE INVOICE
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 text-xs">
          <div>
            <h2 className="font-bold uppercase text-zinc-500 mb-1">Bill / Ship To</h2>
            <p className="font-semibold">{shipAddr.recipientName}</p>
            <p>{shipAddr.flatHouse}, {shipAddr.streetRoad}, {shipAddr.locality}</p>
            <p>{shipAddr.city}, {shipAddr.stateUt} — {shipAddr.pinCode}</p>
            <p>Contact: {shipAddr.deliveryContact}</p>
            {order.companyName && <p className="mt-1"><strong>Company:</strong> {order.companyName}</p>}
            {order.gstin && <p><strong>Buyer GSTIN:</strong> {order.gstin}</p>}
          </div>
          <div className="text-right">
            <h2 className="font-bold uppercase text-zinc-500 mb-1">Payment</h2>
            <p>Method: {order.paymentMethod}</p>
            <p>Status: {order.paymentStatus}</p>
          </div>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-y border-zinc-300 text-left">
              <th className="py-2">Item & SKU</th>
              <th className="py-2">Qty</th>
              <th className="py-2">GST %</th>
              <th className="py-2 text-right">Amount (INR)</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((it) => (
              <tr key={it.id} className="border-b border-zinc-200">
                <td className="py-2.5">
                  <div className="font-semibold">{it.productName}</div>
                  <div className="text-zinc-500">{it.sku} • {it.size} • {it.colorName}</div>
                </td>
                <td className="py-2.5">{it.quantity}</td>
                <td className="py-2.5">{it.gstRatePercent}%</td>
                <td className="py-2.5 text-right font-semibold">₹{it.totalInr.toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-64 text-xs space-y-1">
            <div className="flex justify-between"><span>Subtotal (incl. GST):</span><span>₹{order.subtotalInr.toLocaleString('en-IN')}</span></div>
            {order.discountInr > 0 && <div className="flex justify-between text-emerald-700"><span>Discount:</span><span>-₹{order.discountInr.toLocaleString('en-IN')}</span></div>}
            <div className="flex justify-between"><span>Included GST Component:</span><span>₹{order.gstInr.toLocaleString('en-IN')}</span></div>
            <div className="flex justify-between"><span>Shipping:</span><span>₹{order.shippingFeeInr.toLocaleString('en-IN')}</span></div>
            {order.codFeeInr > 0 && <div className="flex justify-between"><span>COD Fee:</span><span>₹{order.codFeeInr.toLocaleString('en-IN')}</span></div>}
            <div className="flex justify-between font-bold text-sm border-t border-zinc-300 pt-2">
              <span>Grand Total:</span><span>₹{order.totalInr.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-200 flex justify-between items-center no-print">
          <p className="text-[11px] text-zinc-500">Computer-generated LOCKOFF invoice.</p>
          <PrintInvoiceButton />
        </div>
      </div>
    </div>
  );
}
