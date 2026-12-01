'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Ruler,
  Truck,
  ShieldCheck,
  Bell,
  ShoppingBag,
  ZoomIn,
  X,
  Star,
  AlertCircle,
} from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

interface ProductDetailDTO extends ProductCardData {
  skuPrefix: string;
  gstRatePercent: number;
  hsnCode: string | null;
  description: string;
  fabricComposition: string | null;
  gsm: number | null;
  verifiedTechnology: string | null;
  technologyDraft: string | null;
  fit: string;
  careInstructions: string | null;
  modelDetails: string | null;
  returnEligible: boolean;
  returnDays: number;
  sizeChart: {
    name: string;
    unit: string;
    fitType: string;
    tolerance: string;
    rowsJson: string;
  } | null;
  reviews: Array<{
    id: string;
    authorName: string;
    rating: number;
    title: string;
    body: string;
    verifiedPurchase: boolean;
    createdAt: string;
  }>;
}

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlistIds, notify, user } = useStorefront();

  const [product, setProduct] = useState<ProductDetailDTO | null>(null);
  const [related, setRelated] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<{
    valid: boolean;
    serviceable?: boolean;
    city?: string;
    stateUt?: string;
    estimatedDays?: string;
    codAvailable?: boolean;
    error?: string;
  } | null>(null);

  const [restockEmail, setRestockEmail] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const res = await fetch(`/api/products/${slug}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setProduct(data.product);
        setRelated(data.related || []);
        const first = data.product?.variants?.[0];
        if (first) {
          setSelectedColor(first.colorName);
          setSelectedSize(first.size);
        }
        // Track recently viewed
        try {
          const prev = JSON.parse(localStorage.getItem('lockoff_recent') || '[]');
          const next = [data.product, ...prev.filter((i: { id: string }) => i.id !== data.product.id)].slice(0, 6);
          localStorage.setItem('lockoff_recent', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      setLoading(false);
    };
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="aspect-square rounded-2xl bg-white/5 animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 bg-white/5 animate-pulse rounded" />
          <div className="h-24 bg-white/5 animate-pulse rounded" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase">Product Not Found</h1>
        <Link href="/shop" className="inline-block px-5 py-2.5 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase">
          Back to Shop
        </Link>
      </div>
    );
  }

  const isUpgrade = product.collection.slug === 'upgrade';
  const accent = isUpgrade ? '#B6FF00' : '#FF5100';
  const isWishlisted = wishlistIds.includes(product.id);

  const colors = Array.from(new Map(product.variants.map((v) => [v.colorName, v])).values());
  const sizesForColor = product.variants.filter((v) => v.colorName === selectedColor);
  const activeVariant =
    product.variants.find((v) => v.colorName === selectedColor && v.size === selectedSize) ||
    sizesForColor[0] ||
    product.variants[0];

  const available = activeVariant ? Math.max(0, activeVariant.stock - activeVariant.reservedStock) : 0;
  const canBuy = Boolean(activeVariant && (available > 0 || product.preOrderEnabled));

  let sizeRows: Array<Record<string, string>> = [];
  try {
    sizeRows = JSON.parse(product.sizeChart?.rowsJson || '[]');
  } catch {
    sizeRows = [];
  }

  const checkPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/pin-lookup?pin=${encodeURIComponent(pinInput)}`);
    const data = await res.json();
    setPinResult(data);
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/restock-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        variantId: activeVariant?.id,
        email: restockEmail || user?.email,
      }),
    });
    if (res.ok) {
      setRestockEmail('');
      notify('Restock alert saved!', 'success');
    } else {
      const data = await res.json();
      notify(data.error || 'Enter valid email', 'error');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        rating: reviewRating,
        title: reviewTitle,
        body: reviewBody,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Could not submit review', 'error');
      return;
    }
    setReviewTitle('');
    setReviewBody('');
    notify(
      data.review.status === 'APPROVED'
        ? 'Verified buyer review published!'
        : 'Review submitted for moderation.',
      'success'
    );
    if (data.review.status === 'APPROVED') {
      setProduct({ ...product, reviews: [data.review, ...product.reviews] });
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription,
    sku: activeVariant?.sku || product.skuPrefix,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: product.sellingPriceInr,
      availability: available > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Product Image + Zoom */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-2xl bg-[#181818] border border-white/10 flex items-center justify-center p-10 overflow-hidden">
            <img
              src={product.images[0]?.url || '/assets/products/performance-tshirt.png'}
              alt={product.name}
              className="w-full h-full object-contain"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 p-2.5 rounded-full bg-black/80 border border-white/20 text-white hover:border-white"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            {product.modelDetails || 'Illustrative design from LOCKOFF presentation — photography updatable in Super Admin Media Library.'}
          </p>
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <span
                className="px-3 py-1 rounded text-xs font-extrabold uppercase text-black"
                style={{ backgroundColor: accent }}
              >
                {product.collection.name}
              </span>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#FF5100] text-[#FF5100]' : ''}`} />
                {isWishlisted ? 'Saved' : 'Wishlist'}
              </button>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl uppercase mt-3">{product.name}</h1>
            <p className="text-xs uppercase tracking-wider text-zinc-400 mt-1">
              {product.gender} • {product.activity} • Fit: {product.fit}
            </p>
          </div>

          <div className="flex items-baseline gap-3 pb-4 border-b border-white/10">
            <span className="text-3xl font-bold text-white">₹{product.sellingPriceInr.toLocaleString('en-IN')}</span>
            {product.mrpInr > product.sellingPriceInr && (
              <span className="text-base text-zinc-500 line-through">₹{product.mrpInr.toLocaleString('en-IN')}</span>
            )}
            <span className="text-xs text-zinc-400">
              Illustrative INR incl. {product.gstRatePercent}% GST {product.hsnCode ? `(HSN ${product.hsnCode})` : ''}
            </span>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">{product.description}</p>

          {/* Colour Selector */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Colour: <span className="text-white">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c.colorName}
                  type="button"
                  onClick={() => setSelectedColor(c.colorName)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${
                    selectedColor === c.colorName ? 'border-white bg-white/10 text-white' : 'border-white/15 text-zinc-300'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ backgroundColor: c.colorHex }} />
                  {c.colorName}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector + Size Guide */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Size: <span className="text-white">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="text-xs font-semibold text-[#B6FF00] hover:underline flex items-center gap-1"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizesForColor.map((v) => {
                const avail = Math.max(0, v.stock - v.reservedStock);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedSize(v.size)}
                    className={`px-4 py-2 rounded-lg border text-xs font-bold ${
                      selectedSize === v.size
                        ? 'border-[#FF5100] bg-[#FF5100] text-black'
                        : 'border-white/20 text-white hover:border-white'
                    }`}
                  >
                    {v.size} {avail === 0 && !product.preOrderEnabled ? '• 0' : ''}
                  </button>
                );
              })}
            </div>
            <p className="text-xs mt-2 text-zinc-400">
              SKU: <span className="font-mono text-zinc-300">{activeVariant?.sku}</span> •{' '}
              {available > 0 ? (
                <span className="text-emerald-400 font-semibold">{available} units in stock</span>
              ) : product.preOrderEnabled ? (
                <span className="text-amber-300 font-semibold">Pre-order enabled</span>
              ) : (
                <span className="text-zinc-300 font-semibold">Out of stock (0 units)</span>
              )}
            </p>
          </div>

          {/* Add to Bag / Buy Now OR Restock Alert */}
          {canBuy && activeVariant ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <select
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  aria-label="Quantity"
                  className="rounded-md bg-[#141414] border border-white/20 px-3 py-3 text-sm text-white"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>Qty {n}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => addToCart(activeVariant.id, quantity)}
                  className="flex-1 py-3.5 rounded-md font-extrabold text-xs sm:text-sm uppercase tracking-wider text-black flex items-center justify-center gap-2"
                  style={{ backgroundColor: accent }}
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Bag
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await addToCart(activeVariant.id, quantity);
                    if (ok) router.push('/checkout');
                  }}
                  className="px-5 py-3.5 rounded-md border border-white text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-white hover:text-black transition"
                >
                  Buy Now
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#141414] border border-white/15 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FF5100]">
                <Bell className="w-4 h-4" /> Back-in-Stock Alert
              </div>
              <p className="text-xs text-zinc-400">
                Unknown inventory starts at zero until confirmed in Super Admin. Leave your email to be alerted on restock.
              </p>
              <form onSubmit={handleRestock} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder={user?.email || 'you@example.com'}
                  value={restockEmail}
                  onChange={(e) => setRestockEmail(e.target.value)}
                  className="flex-1 rounded-md bg-black border border-white/20 px-3 py-2 text-xs text-white"
                />
                <button type="submit" className="px-4 py-2 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase">
                  Notify Me
                </button>
              </form>
            </div>
          )}

          {/* Delivery PIN Checker */}
          <div className="p-4 rounded-xl bg-[#121212] border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
              <Truck className="w-4 h-4 text-[#B6FF00]" /> Check Delivery & COD Serviceability
            </div>
            <form onSubmit={checkPin} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit Indian PIN (e.g. 400053)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="flex-1 rounded-md bg-black border border-white/20 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="px-4 py-2 rounded-md bg-white/10 text-xs font-bold text-white hover:bg-white/20">
                Check
              </button>
            </form>
            {pinResult && (
              <p className={`text-xs ${pinResult.valid && pinResult.serviceable ? 'text-[#B6FF00]' : 'text-red-400'}`}>
                {pinResult.valid && pinResult.serviceable
                  ? `Serviceable to ${pinResult.city}, ${pinResult.stateUt} • Est. ${pinResult.estimatedDays} • ${
                      pinResult.codAvailable ? 'COD Available' : 'Prepaid Only'
                    }`
                  : pinResult.error || 'Not serviceable for this PIN'}
              </p>
            )}
          </div>

          {/* Fabric Specs & Care (Incomplete claims held in draft!) */}
          <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-white uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#FF5100]" /> Fabric, Care & Returns
            </div>
            {product.specsVerified ? (
              <p className="text-zinc-300">
                <strong>Composition:</strong> {product.fabricComposition} {product.gsm ? `(${product.gsm} GSM)` : ''} •{' '}
                <strong>Technology:</strong> {product.verifiedTechnology}
              </p>
            ) : (
              <p className="text-amber-300/90 flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Fabric composition & technical performance claims are currently in draft pending lab testing verification.
                </span>
              </p>
            )}
            {product.careInstructions && <p className="text-zinc-400"><strong>Care:</strong> {product.careInstructions}</p>}
            <p className="text-zinc-400">
              <strong>Returns:</strong> {product.returnEligible ? `Eligible within ${product.returnDays} days (unworn with tags)` : 'Non-returnable'}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="border-t border-white/10 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-3xl uppercase">Genuine Customer Reviews ({product.reviews.length})</h2>
          {product.reviews.length === 0 ? (
            <p className="text-xs text-zinc-400 p-6 rounded-xl border border-dashed border-white/15">
              No reviews yet for this piece. Verified buyer reviews appear here once submitted.
            </p>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-[#141414] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#B6FF00] font-bold">{'★'.repeat(r.rating)}</span>
                    {r.verifiedPurchase && <span className="text-emerald-400 font-semibold">Verified Buyer</span>}
                  </div>
                  <p className="font-semibold text-sm text-white">{r.title}</p>
                  <p className="text-xs text-zinc-300">{r.body}</p>
                  <p className="text-[11px] text-zinc-500">— {r.authorName}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#121212] border border-white/10 space-y-4 h-fit">
          <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <Star className="w-4 h-4 text-[#FF5100]" /> Write a Review
          </h3>
          <form onSubmit={submitReview} className="space-y-3 text-xs">
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Review headline"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-white"
            />
            <textarea
              required
              rows={3}
              placeholder="Share honest fit, comfort, and workout feedback..."
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-md bg-[#FF5100] text-black font-bold uppercase">
              Submit Review
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-white/10 pt-10">
          <h2 className="font-display text-3xl uppercase mb-6">Complete Your Rotation</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Add-to-Bag Bar */}
      {canBuy && activeVariant && (
        <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-[#101010]/95 backdrop-blur border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-white truncate max-w-[160px]">{product.name}</p>
            <p className="text-xs text-[#FF5100] font-bold">₹{product.sellingPriceInr}</p>
          </div>
          <button
            type="button"
            onClick={() => addToCart(activeVariant.id, 1)}
            className="px-5 py-2.5 rounded-md text-xs font-extrabold uppercase text-black"
            style={{ backgroundColor: accent }}
          >
            Add ({selectedSize})
          </button>
        </div>
      )}

      {/* Zoom Modal */}
      {zoomOpen && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4" onClick={() => setZoomOpen(false)}>
          <button type="button" onClick={() => setZoomOpen(false)} className="absolute top-6 right-6 p-2 rounded-full bg-white/10 text-white">
            <X className="w-6 h-6" />
          </button>
          <img
            src={product.images[0]?.url || '/assets/products/performance-tshirt.png'}
            alt={product.name}
            className="max-h-[85vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && (
        <div className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#141414] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{product.sizeChart?.name || 'Size Guide'}</h3>
              <button type="button" onClick={() => setSizeChartOpen(false)} className="p-1 text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {product.sizeChart && (
              <p className="text-xs text-zinc-400">
                Unit: {product.sizeChart.unit} • Fit: {product.sizeChart.fitType} • Tolerance: {product.sizeChart.tolerance}
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/15 text-zinc-400 uppercase">
                    {sizeRows[0] &&
                      Object.keys(sizeRows[0]).map((k) => (
                        <th key={k} className="py-2 px-3">{k}</th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeRows.map((row, idx) => (
                    <tr key={idx} className="border-b border-white/10 text-zinc-200">
                      {Object.values(row).map((val, i) => (
                        <td key={i} className="py-2 px-3 font-medium">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link href="/fit-finder" className="inline-block text-xs font-bold text-[#B6FF00] underline">
              Or try our interactive Fit Finder →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
