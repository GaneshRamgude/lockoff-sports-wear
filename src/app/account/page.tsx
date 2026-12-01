'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  User,
  MapPin,
  Package,
  Heart,
  Award,
  MessageSquare,
  LogOut,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

interface AccountData {
  user: {
    id: string;
    customerCode: string;
    name: string;
    email: string;
    emailVerified: boolean;
    mobile: string | null;
    mobileVerified: boolean;
    gender: string | null;
    dob: string | null;
    preferredLang: string;
  };
  addresses: Array<{
    id: string;
    recipientName: string;
    deliveryContact: string;
    flatHouse: string;
    streetRoad: string;
    locality: string;
    city: string;
    stateUt: string;
    pinCode: string;
    addressType: string;
    isDefaultShipping: boolean;
  }>;
  preferences: {
    preferredCollection?: string;
    activity?: string;
    topSize?: string;
    bottomSize?: string;
    fitPreference?: string;
    referralCode?: string;
    heightCm?: number | null;
    weightKg?: number | null;
  } | null;
  loyalty: {
    pointsBalance: number;
    lifetimeEarned: number;
    tier: string;
    transactions: Array<{ id: string; delta: number; reason: string; createdAt: string }>;
  } | null;
}

interface OrderDTO {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalInr: number;
  createdAt: string;
  items: Array<{ id: string; productName: string; size: string; colorName: string; quantity: number; totalInr: number }>;
  shipment?: { awbCode: string | null; courierName: string | null; status: string } | null;
  invoice?: { invoiceNumber: string } | null;
}

function AccountContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { notify, refreshUser } = useStorefront();

  const [tab, setTab] = useState(sp.get('tab') || 'profile');
  const [data, setData] = useState<AccountData | null>(null);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [wishlist, setWishlist] = useState<Array<{ id: string; product: { id: string; name: string; slug: string; sellingPriceInr: number; images: Array<{ url: string }> } }>>([]);
  const [tickets, setTickets] = useState<Array<{ id: string; ticketNumber: string; subject: string; status: string; adminReply: string | null }>>([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [editName, setEditName] = useState('');
  const [topSize, setTopSize] = useState('');
  const [bottomSize, setBottomSize] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newFlat, setNewFlat] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newLocality, setNewLocality] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
    const meJson = await meRes.json();
    if (!meJson.user) {
      router.push('/login');
      return;
    }
    setData(meJson);
    setEditName(meJson.user.name || '');
    setTopSize(meJson.preferences?.topSize || '');
    setBottomSize(meJson.preferences?.bottomSize || '');

    const [oRes, wRes, tRes] = await Promise.all([
      fetch('/api/orders', { cache: 'no-store' }),
      fetch('/api/wishlist', { cache: 'no-store' }),
      fetch('/api/support-tickets', { cache: 'no-store' }),
    ]);
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
    if (wRes.ok) setWishlist((await wRes.json()).items || []);
    if (tRes.ok) setTickets((await tRes.json()).tickets || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading || !data) {
    return <div className="max-w-6xl mx-auto px-4 py-16 text-sm text-zinc-400">Loading your account...</div>;
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName, preferences: { topSize, bottomSize } }),
    });
    if (res.ok) {
      await refreshUser();
      await loadAll();
      notify('Profile updated!', 'success');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientName: data.user.name,
        deliveryContact: data.user.mobile || '9820000000',
        flatHouse: newFlat,
        streetRoad: newStreet,
        locality: newLocality,
        city: newCity,
        stateUt: newState,
        pinCode: newPin,
        isDefaultShipping: data.addresses.length === 0,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || 'Could not add address', 'error');
      return;
    }
    setNewPin('');
    setNewFlat('');
    setNewStreet('');
    setNewLocality('');
    await loadAll();
    notify('Address saved!', 'success');
  };

  const handleOrderAction = async (orderId: string, type: 'CANCEL' | 'RETURN') => {
    const reason = prompt(`Enter reason for ${type.toLowerCase()}:`) || 'Customer requested';
    const res = await fetch(`/api/orders/${orderId}/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, reason }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || 'Action failed', 'error');
      return;
    }
    notify(`${type} processed!`, 'success');
    await loadAll();
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/support-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: ticketSubject, message: ticketMsg }),
    });
    if (res.ok) {
      setTicketSubject('');
      setTicketMsg('');
      await loadAll();
      notify('Support ticket opened!', 'success');
    }
  };

  const logout = async (all = false) => {
    await fetch(`/api/auth/logout${all ? '?all=true' : ''}`, { method: 'POST' });
    await refreshUser();
    router.push('/');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Personalized Welcome */}
      <div className="rounded-2xl bg-[#121212] border border-white/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono text-[#B6FF00]">{data.user.customerCode}</span>
          <h1 className="font-display text-3xl sm:text-4xl uppercase mt-0.5">
            Welcome, {data.user.name}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {data.user.email} {data.user.emailVerified ? '✓ Verified' : '(Pending verification)'} •{' '}
            {data.user.mobile || 'No mobile'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/challenge" className="px-4 py-2 rounded-md bg-[#B6FF00] text-black text-xs font-bold uppercase">
            30-Day Challenge
          </Link>
          <button
            type="button"
            onClick={() => logout(false)}
            className="px-4 py-2 rounded-md border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 space-y-1.5">
          {[
            { id: 'profile', label: 'Profile & Security', icon: <User className="w-4 h-4" /> },
            { id: 'orders', label: `Orders & Invoices (${orders.length})`, icon: <Package className="w-4 h-4" /> },
            { id: 'addresses', label: `Addresses (${data.addresses.length})`, icon: <MapPin className="w-4 h-4" /> },
            { id: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: <Heart className="w-4 h-4" /> },
            { id: 'rewards', label: 'LOCKOFF Rewards & Referrals', icon: <Award className="w-4 h-4" /> },
            { id: 'support', label: `Support Tickets (${tickets.length})`, icon: <MessageSquare className="w-4 h-4" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold text-left transition ${
                tab === t.id
                  ? 'bg-[#FF5100] text-black font-bold'
                  : 'bg-[#121212] text-zinc-300 border border-white/10 hover:border-white/30'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 rounded-2xl bg-[#121212] border border-white/15 p-6">
          {tab === 'profile' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">Profile & Fit Preferences</h2>
              <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-zinc-400 mb-1">Full Name</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Preferred Top Size</label>
                  <select value={topSize} onChange={(e) => setTopSize(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                    <option value="">Not set</option>
                    {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Preferred Bottom Size</label>
                  <select value={bottomSize} onChange={(e) => setBottomSize(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                    <option value="">Not set</option>
                    {['XS', 'S', 'M', 'L', 'XL'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="px-5 py-2.5 rounded-md bg-[#FF5100] text-black font-bold uppercase">
                    Save Changes
                  </button>
                </div>
              </form>

              <div className="pt-6 border-t border-white/10 space-y-3">
                <h3 className="text-sm font-bold">Session & Privacy Controls</h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => logout(true)}
                    className="px-4 py-2 rounded-md border border-white/20 text-xs font-semibold hover:border-white"
                  >
                    Logout All Devices
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm('Request account deletion? You will be signed out immediately.')) {
                        await fetch('/api/auth/me', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ requestDeletion: true }),
                        });
                        await refreshUser();
                        router.push('/');
                      }
                    }}
                    className="px-4 py-2 rounded-md border border-red-500/40 text-red-400 text-xs font-semibold hover:bg-red-500/10 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Request Account Deletion
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">Order History</h2>
              {orders.length === 0 ? (
                <p className="text-xs text-zinc-400">No orders placed yet.</p>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono font-bold text-white">{o.orderNumber}</span>
                        <span className="ml-2 text-zinc-400">{new Date(o.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-[#B6FF00]/20 text-[#B6FF00] font-bold uppercase">
                          {o.status}
                        </span>
                        <span className="font-bold text-white">₹{o.totalInr.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                    <div className="text-xs text-zinc-300 space-y-1">
                      {o.items.map((it) => (
                        <div key={it.id}>
                          {it.quantity}× {it.productName} ({it.size}, {it.colorName}) — ₹{it.totalInr}
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10 text-xs">
                      <Link href={`/track?order=${o.orderNumber}`} className="text-[#FF5100] font-semibold hover:underline">
                        Track Lifecycle
                      </Link>
                      {o.invoice && (
                        <Link href={`/account/orders/${o.id}/invoice`} className="text-[#B6FF00] font-semibold hover:underline">
                          GST Invoice ({o.invoice.invoiceNumber})
                        </Link>
                      )}
                      {['PLACED', 'PAYMENT_VERIFIED', 'COD_APPROVED'].includes(o.status) && (
                        <button type="button" onClick={() => handleOrderAction(o.id, 'CANCEL')} className="text-red-400 hover:underline">
                          Cancel Order
                        </button>
                      )}
                      {o.status === 'DELIVERED' && (
                        <button type="button" onClick={() => handleOrderAction(o.id, 'RETURN')} className="text-amber-300 hover:underline">
                          Request Return / Exchange
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">Saved Indian Delivery Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.addresses.map((a) => (
                  <div key={a.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-white">{a.recipientName} ({a.addressType})</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/account/addresses?id=${a.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        className="text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-zinc-300">{a.flatHouse}, {a.streetRoad}, {a.locality}</p>
                    <p className="text-zinc-300">{a.city}, {a.stateUt} — {a.pinCode}</p>
                    {a.isDefaultShipping && <span className="inline-block text-[#B6FF00] font-semibold">Default Shipping</span>}
                  </div>
                ))}
              </div>

              <form onSubmit={addAddress} className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="6-digit PIN (e.g. 400053)"
                  value={newPin}
                  onChange={async (e) => {
                    const v = e.target.value;
                    setNewPin(v);
                    if (/^[1-9][0-9]{5}$/.test(v)) {
                      const r = await fetch(`/api/pin-lookup?pin=${v}`);
                      if (r.ok) {
                        const d = await r.json();
                        setNewCity(d.city || '');
                        setNewState(d.stateUt || '');
                      }
                    }
                  }}
                  className="rounded-md bg-black border border-white/20 px-3 py-2 text-white"
                />
                <input type="text" required placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <input type="text" required placeholder="State/UT" value={newState} onChange={(e) => setNewState(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <input type="text" required placeholder="Flat / House No." value={newFlat} onChange={(e) => setNewFlat(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <input type="text" required placeholder="Street / Road" value={newStreet} onChange={(e) => setNewStreet(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <input type="text" required placeholder="Locality" value={newLocality} onChange={(e) => setNewLocality(e.target.value)} className="rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <button type="submit" className="sm:col-span-3 py-2.5 rounded-md bg-[#FF5100] text-black font-bold uppercase">
                  Add Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">Saved Wishlist</h2>
              {wishlist.length === 0 ? (
                <p className="text-xs text-zinc-400">Your wishlist is empty.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {wishlist.map((w) => (
                    <Link key={w.id} href={`/product/${w.product.slug}`} className="p-4 rounded-xl bg-[#181818] border border-white/10 hover:border-[#FF5100]">
                      <img src={w.product.images[0]?.url} alt={w.product.name} className="h-28 mx-auto object-contain" />
                      <p className="text-sm font-bold text-white mt-2">{w.product.name}</p>
                      <p className="text-xs text-[#FF5100]">₹{w.product.sellingPriceInr}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'rewards' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-[#181818] border border-[#B6FF00]/40">
                  <p className="text-xs text-zinc-400 uppercase">LOCKOFF Rewards Balance</p>
                  <p className="text-3xl font-bold text-[#B6FF00] mt-1">{data.loyalty?.pointsBalance ?? 0} pts</p>
                  <p className="text-xs text-zinc-400 mt-1">Tier: {data.loyalty?.tier || 'STARTER'}</p>
                </div>
                <div className="p-5 rounded-xl bg-[#181818] border border-[#FF5100]/40">
                  <p className="text-xs text-zinc-400 uppercase">Your Referral Code</p>
                  <p className="text-2xl font-mono font-bold text-[#FF5100] mt-1">
                    {data.preferences?.referralCode || 'LOCKSTART'}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">Share with friends to earn bonus points on signup.</p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <h3 className="font-bold text-zinc-300 uppercase">Points Ledger</h3>
                {(data.loyalty?.transactions || []).map((t) => (
                  <div key={t.id} className="flex justify-between p-2.5 rounded bg-black/50 border border-white/10">
                    <span>{t.reason}</span>
                    <span className={t.delta >= 0 ? 'text-[#B6FF00] font-bold' : 'text-red-400 font-bold'}>
                      {t.delta >= 0 ? `+${t.delta}` : t.delta} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">Support Tickets</h2>
              <form onSubmit={createTicket} className="space-y-3 text-xs">
                <input type="text" required placeholder="Subject" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <textarea required rows={3} placeholder="Describe your issue (min 10 chars)" value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-white" />
                <button type="submit" className="px-5 py-2.5 rounded-md bg-[#FF5100] text-black font-bold uppercase">
                  Open Support Ticket
                </button>
              </form>
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold">{t.ticketNumber} — {t.subject}</span>
                      <span className="text-[#B6FF00]">{t.status}</span>
                    </div>
                    {t.adminReply && (
                      <p className="text-emerald-300 flex items-center gap-1 pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Reply: {t.adminReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto p-10 text-sm text-zinc-400">Loading account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
