'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Minus, Trash2, ArrowRight, Bookmark } from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, applyCoupon } = useStorefront();
  const [coupon, setCoupon] = useState('');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-display text-4xl uppercase">Shopping Bag</h1>

      {cart.items.length === 0 ? (
        <div className="rounded-2xl bg-[#121212] border border-white/10 p-12 text-center space-y-4">
          <p className="text-zinc-400">Your bag is currently empty.</p>
          <Link href="/shop" className="inline-block px-6 py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase">
            Shop LOCKOFF Gear
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => {
              const unit = item.variant.priceOverrideInr ?? item.variant.product.sellingPriceInr;
              return (
                <div key={item.id} className="p-4 rounded-2xl bg-[#121212] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <img
                    src={item.variant.product.images[0]?.url || '/assets/products/performance-tshirt.png'}
                    alt={item.variant.product.name}
                    className="w-24 h-24 rounded-xl bg-[#1D1D1D] object-contain p-2"
                  />
                  <div className="flex-1">
                    <Link href={`/product/${item.variant.product.slug}`} className="font-bold text-white hover:text-[#FF5100]">
                      {item.variant.product.name}
                    </Link>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      SKU: {item.variant.sku} • Size {item.variant.size} • {item.variant.colorName}
                    </p>
                    <p className="text-sm font-bold text-white mt-1">₹{unit.toLocaleString('en-IN')} each</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded border border-white/15 bg-black">
                      <button type="button" onClick={() => item.quantity > 1 ? updateCartItem(item.id, { quantity: item.quantity - 1 }) : removeCartItem(item.id)} className="p-2 text-zinc-300">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-bold">{item.quantity}</span>
                      <button type="button" onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })} className="p-2 text-zinc-300">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button type="button" onClick={() => updateCartItem(item.id, { savedForLater: true })} title="Save for later" className="p-2 text-zinc-400 hover:text-[#B6FF00]">
                      <Bookmark className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => removeCartItem(item.id)} title="Remove" className="p-2 text-zinc-400 hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#121212] border border-white/15 p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold uppercase">Order Summary</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyCoupon(coupon);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Coupon code (WELCOME10)"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                className="flex-1 rounded-md bg-black border border-white/20 px-3 py-2 text-xs text-white uppercase"
              />
              <button type="submit" className="px-4 py-2 rounded-md bg-white/10 text-xs font-bold uppercase">
                Apply
              </button>
            </form>
            <div className="space-y-2 text-xs text-zinc-300 pt-2 border-t border-white/10">
              <div className="flex justify-between"><span>Subtotal (incl. GST)</span><span>₹{cart.subtotalInr.toLocaleString('en-IN')}</span></div>
              {cart.discountInr > 0 && <div className="flex justify-between text-[#B6FF00]"><span>Discount ({cart.couponCode})</span><span>-₹{cart.discountInr.toLocaleString('en-IN')}</span></div>}
              <div className="flex justify-between"><span>Shipping</span><span>{cart.shippingFeeInr === 0 ? 'FREE' : `₹${cart.shippingFeeInr}`}</span></div>
              <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/10">
                <span>Total</span><span>₹{cart.totalInr.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <Link href="/checkout" className="w-full py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase flex items-center justify-center gap-2">
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
