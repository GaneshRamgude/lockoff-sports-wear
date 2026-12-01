'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Plus, Minus, Trash2, Bookmark, Tag, ArrowRight } from 'lucide-react';
import { useStorefront } from './StorefrontProvider';

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartItem, removeCartItem, applyCoupon, config } =
    useStorefront();
  const [couponInput, setCouponInput] = useState('');

  if (!cartOpen) return null;

  const freeThreshold = cart.freeShippingThresholdInr || config.shipping.freeShippingThresholdInr || 1999;
  const remainingForFree = Math.max(0, freeThreshold - cart.subtotalInr);
  const progressPct = Math.min(100, Math.round((cart.subtotalInr / freeThreshold) * 100));

  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-black/75 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div className="w-full max-w-md bg-[#101010] border-l border-white/15 h-full flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white uppercase tracking-wide">Your Bag</h2>
            <p className="text-xs text-zinc-400">
              {cart.items.reduce((s, i) => s + i.quantity, 0)} item(s) • Persistent across sessions
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-2 rounded-full hover:bg-white/10 text-zinc-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-4 py-3 bg-[#181818] border-b border-white/10">
          <p className="text-xs text-zinc-200 mb-1.5">
            {remainingForFree === 0
              ? 'You unlocked FREE standard shipping!'
              : `Add ₹${remainingForFree.toLocaleString('en-IN')} more for FREE shipping (above ₹${freeThreshold.toLocaleString('en-IN')})`}
          </p>
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#B6FF00] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.items.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-zinc-400 text-sm">Your LOCKOFF bag is empty.</p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="inline-block px-5 py-2.5 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase tracking-wider"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.items.map((item) => {
              const unitPrice = item.variant.priceOverrideInr ?? item.variant.product.sellingPriceInr;
              return (
                <div key={item.id} className="flex gap-3 p-3 rounded-xl bg-[#181818] border border-white/10">
                  <img
                    src={item.variant.product.images[0]?.url || '/assets/products/performance-tshirt.png'}
                    alt={item.variant.product.name}
                    className="w-20 h-20 object-contain rounded-lg bg-[#242424] p-2 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/product/${item.variant.product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="text-sm font-semibold text-white hover:text-[#FF5100] truncate block"
                    >
                      {item.variant.product.name}
                    </Link>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {item.variant.size} • {item.variant.colorName}
                    </p>
                    <p className="text-sm font-bold text-white mt-1">
                      ₹{(unitPrice * item.quantity).toLocaleString('en-IN')}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center rounded border border-white/15 bg-black">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? updateCartItem(item.id, { quantity: item.quantity - 1 })
                              : removeCartItem(item.id)
                          }
                          aria-label="Decrease quantity"
                          className="p-1.5 text-zinc-300 hover:text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                          aria-label="Increase quantity"
                          className="p-1.5 text-zinc-300 hover:text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { savedForLater: true })}
                          title="Save for later"
                          className="text-zinc-400 hover:text-[#B6FF00] p-1"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.id)}
                          aria-label="Remove item"
                          className="text-zinc-400 hover:text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {cart.savedItems.length > 0 && (
            <div className="pt-4 border-t border-white/10">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
                Saved for Later ({cart.savedItems.length})
              </p>
              <div className="space-y-2">
                {cart.savedItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#161616] border border-white/10 text-xs">
                    <div>
                      <p className="font-medium text-white">{item.variant.product.name}</p>
                      <p className="text-zinc-400">{item.variant.size} • {item.variant.colorName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateCartItem(item.id, { savedForLater: false })}
                      className="text-[#FF5100] font-semibold hover:underline"
                    >
                      Move to Bag
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer / Coupon / Totals */}
        {cart.items.length > 0 && (
          <div className="p-4 border-t border-white/10 bg-[#141414] space-y-3">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await applyCoupon(couponInput);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Coupon (e.g. WELCOME10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/15 pl-8 pr-3 py-2 text-xs text-white uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-md bg-white/10 text-xs font-bold text-white hover:bg-white/20"
              >
                Apply
              </button>
            </form>

            {cart.couponCode && (
              <div className="flex items-center justify-between text-xs text-[#B6FF00]">
                <span>Applied: {cart.couponCode}</span>
                <button type="button" onClick={() => applyCoupon('')} className="underline text-zinc-400">
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-1 text-xs text-zinc-300">
              <div className="flex justify-between">
                <span>Subtotal (incl. GST)</span>
                <span>₹{cart.subtotalInr.toLocaleString('en-IN')}</span>
              </div>
              {cart.discountInr > 0 && (
                <div className="flex justify-between text-[#B6FF00]">
                  <span>Discount</span>
                  <span>-₹{cart.discountInr.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Estimated Shipping</span>
                <span>{cart.shippingFeeInr === 0 ? 'FREE' : `₹${cart.shippingFeeInr}`}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-1.5 border-t border-white/10">
                <span>Total</span>
                <span>₹{cart.totalInr.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="py-2.5 rounded-md border border-white/20 text-center text-xs font-bold uppercase text-white hover:border-white"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="py-2.5 rounded-md bg-[#FF5100] text-center text-xs font-bold uppercase text-black flex items-center justify-center gap-1 hover:opacity-90"
              >
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
