'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, CreditCard, Truck, AlertCircle } from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, user, config, notify, refreshCart } = useStorefront();

  const [idempotencyKey] = useState(() => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestMobile, setGuestMobile] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [deliveryContact, setDeliveryContact] = useState('');
  const [flatHouse, setFlatHouse] = useState('');
  const [streetRoad, setStreetRoad] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [stateUt, setStateUt] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'CASHFREE' | 'COD'>('RAZORPAY');
  const [submitting, setSubmitting] = useState(false);

  // Test-mode payment gateway modal
  const [pendingOrder, setPendingOrder] = useState<{ id: string; orderNumber: string; totalInr: number } | null>(null);

  useEffect(() => {
    if (user) {
      fetch('/api/auth/me')
        .then((r) => r.json())
        .then((d) => {
          const def = d.addresses?.[0];
          if (def) {
            setRecipientName(def.recipientName || user.name);
            setDeliveryContact(def.deliveryContact || user.mobile || '');
            setFlatHouse(def.flatHouse || '');
            setStreetRoad(def.streetRoad || '');
            setLocality(def.locality || '');
            setCity(def.city || '');
            setStateUt(def.stateUt || '');
            setPinCode(def.pinCode || '');
          } else {
            setRecipientName(user.name);
            setDeliveryContact(user.mobile || '');
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handlePin = async (val: string) => {
    setPinCode(val);
    if (/^[1-9][0-9]{5}$/.test(val)) {
      const r = await fetch(`/api/pin-lookup?pin=${val}`);
      if (r.ok) {
        const d = await r.json();
        if (d.valid) {
          setCity(d.city || '');
          setStateUt(d.stateUt || '');
        }
      }
    }
  };

  const codFee = paymentMethod === 'COD' ? config.shipping.codFeeInr : 0;
  const finalTotal = cart.totalInr + codFee;

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          paymentMethod,
          guestEmail: user ? undefined : guestEmail,
          guestMobile: user ? undefined : guestMobile,
          shippingAddress: {
            recipientName,
            deliveryContact,
            flatHouse,
            streetRoad,
            locality,
            city,
            stateUt,
            pinCode,
            addressType: 'HOME',
          },
          sameAsShipping,
          companyName: companyName || undefined,
          gstin: gstin || undefined,
          couponCode: cart.couponCode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Checkout failed', 'error');
        setSubmitting(false);
        return;
      }

      await refreshCart();
      if (paymentMethod === 'COD') {
        router.push(`/order-confirmation/${data.order.orderNumber}`);
      } else {
        setPendingOrder({
          id: data.order.id,
          orderNumber: data.order.orderNumber,
          totalInr: data.order.totalInr,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const completeTestPayment = async (outcome: 'SUCCESS' | 'FAILED') => {
    if (!pendingOrder) return;
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: pendingOrder.id,
        gatewayPaymentId: `pay_test_${Date.now()}`,
        simulateOutcome: outcome,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Payment failed; stock released.', 'error');
      setPendingOrder(null);
      router.push('/cart');
      return;
    }
    router.push(`/order-confirmation/${pendingOrder.orderNumber}`);
  };

  if (cart.items.length === 0 && !pendingOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase">Your Bag is Empty</h1>
        <Link href="/shop" className="inline-block px-6 py-3 rounded-md bg-[#FF5100] text-black text-xs font-bold uppercase">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display text-4xl uppercase">Checkout</h1>
        {config.business.storeMode !== 'LIVE' && (
          <p className="text-xs text-[#B6FF00] mt-1 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4" /> Test Mode Active: Server-side order, stock, GST & invoice pipelines run end-to-end with zero real charges.
          </p>
        )}
      </div>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {!user && (
            <div className="p-6 rounded-2xl bg-[#121212] border border-white/15 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase">Guest Contact</h2>
                <Link href="/login" className="text-xs text-[#FF5100] underline">Already registered? Sign in</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <input type="email" required placeholder="Email for order updates" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
                <input type="tel" required placeholder="Mobile (+91)" value={guestMobile} onChange={(e) => setGuestMobile(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              </div>
            </div>
          )}

          <div className="p-6 rounded-2xl bg-[#121212] border border-white/15 space-y-4">
            <h2 className="text-sm font-bold uppercase flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF5100]" /> Delivery Address (India)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <input type="text" required placeholder="Recipient Full Name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="tel" required placeholder="Delivery Contact" value={deliveryContact} onChange={(e) => setDeliveryContact(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required maxLength={6} placeholder="6-digit Indian PIN (e.g. 400053)" value={pinCode} onChange={(e) => handlePin(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required placeholder="Flat / House No." value={flatHouse} onChange={(e) => setFlatHouse(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required placeholder="Street / Road" value={streetRoad} onChange={(e) => setStreetRoad(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required placeholder="Locality" value={locality} onChange={(e) => setLocality(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
              <input type="text" required placeholder="State / UT" value={stateUt} onChange={(e) => setStateUt(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2.5 text-white" />
            </div>

            <div className="pt-3 border-t border-white/10 space-y-3 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={sameAsShipping} onChange={(e) => setSameAsShipping(e.target.checked)} className="accent-[#FF5100]" />
                <span>Billing address same as shipping</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Company Name (Optional B2B Invoice)" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <input type="text" placeholder="GSTIN (Optional)" value={gstin} onChange={(e) => setGstin(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white uppercase" />
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#121212] border border-white/15 space-y-4">
            <h2 className="text-sm font-bold uppercase flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#B6FF00]" /> Payment Method
            </h2>
            <div className="space-y-2 text-xs">
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-black border border-white/15 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <input type="radio" name="pm" checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="accent-[#FF5100]" />
                  <span><strong>Razorpay</strong> — UPI, Cards, Net Banking, Wallets</span>
                </div>
                <span className="text-[#B6FF00] font-semibold">Instant</span>
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-black border border-white/15 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <input type="radio" name="pm" checked={paymentMethod === 'CASHFREE'} onChange={() => setPaymentMethod('CASHFREE')} className="accent-[#FF5100]" />
                  <span><strong>Cashfree</strong> — UPI & Cards</span>
                </div>
                <span className="text-zinc-400">Test Ready</span>
              </label>
              {config.flags.cod !== false && config.shipping.codEnabled && (
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-black border border-white/15 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input type="radio" name="pm" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="accent-[#FF5100]" />
                    <span><strong>Cash on Delivery (COD)</strong></span>
                  </div>
                  <span className="text-amber-300">+₹{config.shipping.codFeeInr} fee</span>
                </label>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> We never store CVV, card PIN, or UPI PIN.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#121212] border border-white/15 p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold uppercase">Summary ({cart.items.length} items)</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
            {cart.items.map((i) => (
              <div key={i.id} className="flex justify-between text-zinc-300">
                <span>{i.quantity}× {i.variant.product.name} ({i.variant.size})</span>
                <span>₹{((i.variant.priceOverrideInr ?? i.variant.product.sellingPriceInr) * i.quantity).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 text-xs text-zinc-300 pt-3 border-t border-white/10">
            <div className="flex justify-between"><span>Subtotal (incl. GST)</span><span>₹{cart.subtotalInr.toLocaleString('en-IN')}</span></div>
            {cart.discountInr > 0 && <div className="flex justify-between text-[#B6FF00]"><span>Discount</span><span>-₹{cart.discountInr.toLocaleString('en-IN')}</span></div>}
            <div className="flex justify-between"><span>Shipping</span><span>{cart.shippingFeeInr === 0 ? 'FREE' : `₹${cart.shippingFeeInr}`}</span></div>
            {codFee > 0 && <div className="flex justify-between text-amber-300"><span>COD Handling Fee</span><span>₹{codFee}</span></div>}
            <div className="flex justify-between text-lg font-bold text-white pt-2 border-t border-white/10">
              <span>Total Payable</span><span>₹{finalTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-wider hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Securing Order...' : paymentMethod === 'COD' ? 'Confirm COD Order' : `Pay ₹${finalTotal.toLocaleString('en-IN')}`}
          </button>
        </div>
      </form>

      {/* Test-Mode Gateway Verification Modal */}
      {pendingOrder && (
        <div className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#141414] border border-[#B6FF00]/40 p-6 space-y-5 text-center">
            <span className="inline-block px-3 py-1 rounded bg-[#B6FF00] text-black text-[11px] font-extrabold uppercase">
              {paymentMethod} Test Mode Gateway
            </span>
            <h3 className="text-xl font-bold text-white">Order {pendingOrder.orderNumber}</h3>
            <p className="text-2xl font-extrabold text-[#FF5100]">₹{pendingOrder.totalInr.toLocaleString('en-IN')}</p>
            <p className="text-xs text-zinc-400">
              Simulate server-side payment verification or failure (failed payments automatically release reserved stock).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => completeTestPayment('FAILED')}
                className="py-2.5 rounded-md border border-red-500/50 text-red-400 text-xs font-bold uppercase"
              >
                Simulate Failure
              </button>
              <button
                type="button"
                onClick={() => completeTestPayment('SUCCESS')}
                className="py-2.5 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase"
              >
                Verify Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
