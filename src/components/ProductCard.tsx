'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Eye, Bell, ShoppingBag, X } from 'lucide-react';
import { useStorefront } from './StorefrontProvider';

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  gender: string;
  activity: string;
  mrpInr: number;
  sellingPriceInr: number;
  shortDescription: string;
  isLimitedDrop: boolean;
  preOrderEnabled: boolean;
  specsVerified: boolean;
  collection: { name: string; slug: string; accentHex: string };
  images: Array<{ url: string; altText: string }>;
  variants: Array<{
    id: string;
    sku: string;
    size: string;
    colorName: string;
    colorHex: string;
    stock: number;
    reservedStock: number;
    lowStockThreshold: number;
  }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { wishlistIds, toggleWishlist, addToCart, notify, config } = useStorefront();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');
  const [restockEmail, setRestockEmail] = useState('');
  const [restockSent, setRestockSent] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const totalAvailable = product.variants.reduce(
    (sum, v) => sum + Math.max(0, v.stock - v.reservedStock),
    0
  );
  const lowestThreshold = product.variants[0]?.lowStockThreshold ?? 5;
  const isOutOfStock = totalAvailable === 0 && !product.preOrderEnabled;
  const isLowStock = totalAvailable > 0 && totalAvailable <= lowestThreshold;
  const isUpgrade = product.collection.slug === 'upgrade';
  const accentColor = isUpgrade ? '#B6FF00' : '#FF5100';

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.colorName, v])).values()
  );

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/restock-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        variantId: selectedVariant?.id,
        email: restockEmail,
      }),
    });
    if (res.ok) {
      setRestockSent(true);
      notify('Restock alert saved! We will notify you when inventory arrives.', 'success');
    } else {
      const data = await res.json();
      notify(data.error || 'Enter a valid email', 'error');
    }
  };

  return (
    <>
      <article className="group relative flex flex-col rounded-xl bg-[#141414] border border-white/10 overflow-hidden transition-all duration-300 hover:border-white/30">
        {/* Image Frame */}
        <div className="relative aspect-square bg-[#1C1C1C] overflow-hidden">
          <Link href={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={product.images[0]?.url || '/assets/products/performance-tshirt.png'}
              alt={product.images[0]?.altText || product.name}
              loading="lazy"
              className="w-full h-full object-contain p-6 transition-transform duration-500 group-hover:scale-105"
            />
          </Link>

          {/* Top Left Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider text-black"
              style={{ backgroundColor: accentColor }}
            >
              {product.collection.name}
            </span>
            {product.isLimitedDrop && config.flags.limited_drops !== false && (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-black/80 border border-[#B6FF00]/50 text-[#B6FF00] text-[10px] font-semibold uppercase tracking-wider">
                Limited Drop
              </span>
            )}
          </div>

          {/* Top Right Stock + Wishlist */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="p-2 rounded-full bg-black/70 border border-white/15 text-white hover:border-[#FF5100] transition"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#FF5100] text-[#FF5100]' : ''}`} />
            </button>
          </div>

          {/* Real Stock Label */}
          <div className="absolute bottom-3 left-3">
            {isOutOfStock ? (
              <span className="px-2.5 py-1 rounded bg-black/85 border border-white/20 text-xs font-semibold text-zinc-300">
                Out of Stock
              </span>
            ) : product.preOrderEnabled && totalAvailable === 0 ? (
              <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-xs font-semibold text-amber-300">
                Pre-Order Open
              </span>
            ) : isLowStock ? (
              <span className="px-2.5 py-1 rounded bg-[#FF5100]/20 border border-[#FF5100] text-xs font-semibold text-[#FF5100]">
                Low Stock ({totalAvailable} left)
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-300">
                In Stock
              </span>
            )}
          </div>

          {/* Quick View Trigger */}
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            aria-label={`Quick view ${product.name}`}
            className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded bg-black/80 border border-white/15 text-xs font-medium text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition flex items-center gap-1 hover:border-white"
          >
            <Eye className="w-3.5 h-3.5" /> Quick View
          </button>
        </div>

        {/* Details */}
        <div className="p-4 flex flex-col flex-1 justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
              <span>{product.gender} • {product.activity}</span>
              {!product.specsVerified && (
                <span className="text-zinc-500" title="Fabric claims held in draft until lab verification">
                  Illustrative
                </span>
              )}
            </div>
            <Link href={`/product/${product.slug}`} className="block font-semibold text-base text-white hover:text-[#FF5100] transition">
              {product.name}
            </Link>
            <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{product.shortDescription}</p>
          </div>

          {/* Color Swatches */}
          <div className="flex items-center gap-2">
            {uniqueColors.map((c) => (
              <span
                key={c.colorName}
                title={c.colorName}
                className="w-4 h-4 rounded-full border border-white/30 inline-block"
                style={{ backgroundColor: c.colorHex }}
              />
            ))}
            <span className="text-[11px] text-zinc-500 ml-1">
              {product.variants.length} variants
            </span>
          </div>

          {/* Price & CTA */}
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div>
              <span className="text-lg font-bold text-white">₹{product.sellingPriceInr.toLocaleString('en-IN')}</span>
              {product.mrpInr > product.sellingPriceInr && (
                <span className="ml-2 text-xs text-zinc-500 line-through">
                  ₹{product.mrpInr.toLocaleString('en-IN')}
                </span>
              )}
              <div className="text-[10px] text-zinc-500">Incl. GST</div>
            </div>

            {isOutOfStock ? (
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                className="px-3 py-2 rounded-md border border-white/20 text-xs font-semibold text-zinc-200 hover:border-[#FF5100] hover:text-[#FF5100] transition flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" /> Notify Me
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const firstInStock = product.variants.find((v) => v.stock - v.reservedStock > 0) || product.variants[0];
                  if (firstInStock) addToCart(firstInStock.id, 1);
                }}
                className="px-3.5 py-2 rounded-md text-xs font-bold uppercase tracking-wider text-black transition flex items-center gap-1.5 hover:opacity-90"
                style={{ backgroundColor: accentColor }}
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Quick Add
              </button>
            )}
          </div>
        </div>
      </article>

      {/* Quick View / Restock Modal */}
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${product.name}`}
        >
          <div className="relative w-full max-w-2xl rounded-2xl bg-[#141414] border border-white/15 p-6 shadow-2xl grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-[#1E1E1E] rounded-xl flex items-center justify-center p-6">
              <img
                src={product.images[0]?.url || '/assets/products/performance-tshirt.png'}
                alt={product.name}
                className="w-full max-h-64 object-contain"
              />
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded text-[11px] font-bold uppercase text-black mb-2"
                  style={{ backgroundColor: accentColor }}
                >
                  {product.collection.name}
                </span>
                <h3 className="text-xl font-bold text-white">{product.name}</h3>
                <p className="text-lg font-bold mt-1" style={{ color: accentColor }}>
                  ₹{product.sellingPriceInr.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-zinc-400">incl. GST</span>
                </p>
                <p className="text-xs text-zinc-300 mt-2">{product.shortDescription}</p>

                <div className="mt-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Select Size & Colour
                  </label>
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    className="w-full rounded-md bg-[#080808] border border-white/20 px-3 py-2 text-sm text-white"
                  >
                    {product.variants.map((v) => {
                      const avail = Math.max(0, v.stock - v.reservedStock);
                      return (
                        <option key={v.id} value={v.id}>
                          {v.size} — {v.colorName} ({avail > 0 ? `${avail} in stock` : 'Out of stock'})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {selectedVariant && (selectedVariant.stock - selectedVariant.reservedStock > 0 || product.preOrderEnabled) ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await addToCart(selectedVariant.id, 1);
                      if (ok) setQuickViewOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-md font-bold text-sm text-black uppercase tracking-wider"
                    style={{ backgroundColor: accentColor }}
                  >
                    Add to Bag
                  </button>
                  <Link
                    href={`/product/${product.slug}`}
                    className="px-4 py-2.5 rounded-md border border-white/20 text-sm text-white hover:border-white"
                  >
                    Full Details
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 border-t border-white/10 pt-3">
                  <p className="text-xs text-zinc-400">
                    This variant currently has 0 confirmed stock. Enter your email for an instant restock alert:
                  </p>
                  {restockSent ? (
                    <p className="text-xs text-[#B6FF00] font-semibold">Alert registered! You will be notified first.</p>
                  ) : (
                    <form onSubmit={handleRestockSubmit} className="flex gap-2">
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={restockEmail}
                        onChange={(e) => setRestockEmail(e.target.value)}
                        className="flex-1 rounded-md bg-[#080808] border border-white/20 px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase"
                      >
                        Notify
                      </button>
                    </form>
                  )}
                  <Link
                    href={`/product/${product.slug}`}
                    className="block text-center text-xs text-zinc-300 underline hover:text-white"
                  >
                    View full product details & size guide
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
