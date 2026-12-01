'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Package,
  Boxes,
  Ruler,
  Palette,
  Image as ImageIcon,
  FileText,
  Megaphone,
  ShoppingCart,
  Users,
  FormInput,
  Settings,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';
import { AdminCatalogPanels } from '@/components/admin/AdminCatalogPanels';
import { AdminCmsPanels } from '@/components/admin/AdminCmsPanels';
import { AdminOpsPanels } from '@/components/admin/AdminOpsPanels';

type AdminTab =
  | 'overview'
  | 'business'
  | 'products'
  | 'inventory'
  | 'size-charts'
  | 'theme'
  | 'media'
  | 'pages'
  | 'marketing'
  | 'orders'
  | 'customers'
  | 'registration-fields'
  | 'settings'
  | 'controls';

export default function SuperAdminPage() {
  const router = useRouter();
  const { notify, refreshUser } = useStorefront();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<{ name: string; email: string; role: string } | null>(null);

  // Overview state
  const [overview, setOverview] = useState<{
    metrics: {
      totalOrders: number;
      paidOrdersCount: number;
      totalRevenueInr: number;
      customerCount: number;
      productCount: number;
      lowStockCount: number;
      outOfStockCount: number;
      returnRatePercent: number;
      ticketsOpen: number;
    };
    launchGates: Array<{ key: string; label: string; passed: boolean }>;
    storeMode: string;
  } | null>(null);

  // Business state
  const [biz, setBiz] = useState<Record<string, string>>({});

  useEffect(() => {
    const checkAuth = async () => {
      const me = await fetch('/api/auth/me', { cache: 'no-store' });
      const meJson = await me.json();
      if (!meJson.user || meJson.user.role === 'CUSTOMER' || !meJson.mfaVerified) {
        router.push('/admin/login');
        return;
      }
      setAdminUser(meJson.user);
      setAuthorized(true);

      const ov = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (ov.ok) setOverview(await ov.json());
      const bz = await fetch('/api/admin/business', { cache: 'no-store' });
      if (bz.ok) setBiz((await bz.json()).business || {});
      setLoading(false);
    };
    checkAuth();
  }, [router]);

  if (loading || !authorized) {
    return <div className="max-w-7xl mx-auto p-12 text-sm text-zinc-400">Verifying Super Admin MFA session...</div>;
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview & Launch Gates', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'business', label: 'Business & Store Mode', icon: <Building2 className="w-4 h-4" /> },
    { id: 'products', label: 'Products & CSV', icon: <Package className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory & Ledger', icon: <Boxes className="w-4 h-4" /> },
    { id: 'size-charts', label: 'Size Charts', icon: <Ruler className="w-4 h-4" /> },
    { id: 'theme', label: 'Visual Theme Editor', icon: <Palette className="w-4 h-4" /> },
    { id: 'media', label: 'Media Library', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'pages', label: 'Policies & Pages CMS', icon: <FileText className="w-4 h-4" /> },
    { id: 'marketing', label: 'Marketing CMS', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders & Fulfilment', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers & Loyalty', icon: <Users className="w-4 h-4" /> },
    { id: 'registration-fields', label: 'Registration Builder', icon: <FormInput className="w-4 h-4" /> },
    { id: 'settings', label: 'Payment & Shipping', icon: <Settings className="w-4 h-4" /> },
    { id: 'controls', label: 'Flags, RBAC & Audit', icon: <Sliders className="w-4 h-4" /> },
  ];

  const saveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/business', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(biz),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.blockers ? `Launch gate blocked: ${d.blockers.join('; ')}` : d.error, 'error');
      return;
    }
    setBiz(d.business);
    notify('Business settings & store mode saved!', 'success');
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Admin Top Bar */}
      <div className="rounded-2xl bg-[#121212] border border-[#B6FF00]/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#B6FF00]">
            {adminUser?.role} • MFA VERIFIED
          </span>
          <h1 className="font-display text-3xl uppercase">LOCKOFF Super Admin CMS</h1>
          <p className="text-xs text-zinc-400">Signed in as {adminUser?.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="px-4 py-2 rounded-md border border-white/20 text-xs font-bold uppercase hover:border-white">
            View Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              await refreshUser();
              router.push('/');
            }}
            className="px-4 py-2 rounded-md bg-white/10 text-xs font-bold uppercase flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-1">
          {navItems.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setTab(n.id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                tab === n.id
                  ? 'bg-[#FF5100] text-black font-bold'
                  : 'bg-[#121212] text-zinc-300 border border-white/10 hover:border-white/30'
              }`}
            >
              {n.icon} {n.label}
            </button>
          ))}
        </aside>

        {/* Active Panel */}
        <div className="lg:col-span-9 rounded-2xl bg-[#121212] border border-white/15 p-6">
          {tab === 'overview' && overview && (
            <div className="space-y-8">
              <div>
                <h2 className="text-xl font-bold">Real-Time Store Metrics (Zero Fictional Numbers)</h2>
                <p className="text-xs text-zinc-400">All values queried live from the database.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#181818] border border-white/10">
                  <p className="text-zinc-400 uppercase">Paid Revenue</p>
                  <p className="text-2xl font-bold text-[#B6FF00] mt-1">₹{overview.metrics.totalRevenueInr.toLocaleString('en-IN')}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#181818] border border-white/10">
                  <p className="text-zinc-400 uppercase">Total Orders</p>
                  <p className="text-2xl font-bold text-white mt-1">{overview.metrics.totalOrders}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#181818] border border-white/10">
                  <p className="text-zinc-400 uppercase">Customers</p>
                  <p className="text-2xl font-bold text-white mt-1">{overview.metrics.customerCount}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#181818] border border-white/10">
                  <p className="text-zinc-400 uppercase">Out-of-Stock Variants</p>
                  <p className="text-2xl font-bold text-[#FF5100] mt-1">{overview.metrics.outOfStockCount}</p>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase">Phase 5 Launch Readiness Gates</h3>
                  <span className="px-2.5 py-0.5 rounded bg-white/10 text-xs font-mono">{overview.storeMode}</span>
                </div>
                <div className="space-y-2 text-xs">
                  {overview.launchGates.map((g) => (
                    <div key={g.key} className="flex items-center gap-2.5 p-2.5 rounded bg-black/50 border border-white/10">
                      {g.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#B6FF00] shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span className={g.passed ? 'text-zinc-200' : 'text-amber-200'}>{g.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'business' && (
            <form onSubmit={saveBusiness} className="space-y-5 text-xs">
              <h2 className="text-xl font-bold">Business Settings & Store Mode</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 mb-1">Store Mode</label>
                  <select
                    value={biz.storeMode || 'MAINTENANCE_TEST'}
                    onChange={(e) => setBiz({ ...biz, storeMode: e.target.value })}
                    className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white"
                  >
                    <option value="COMING_SOON">Coming Soon (Brand & Newsletter Only)</option>
                    <option value="MAINTENANCE_TEST">Maintenance / Test Mode</option>
                    <option value="LIVE">Live Storefront (Requires Launch Gates)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Brand Name</label>
                  <input type="text" value={biz.brandName || ''} onChange={(e) => setBiz({ ...biz, brandName: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Tagline</label>
                  <input type="text" value={biz.tagline || ''} onChange={(e) => setBiz({ ...biz, tagline: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Brand Message</label>
                  <input type="text" value={biz.brandMessage || ''} onChange={(e) => setBiz({ ...biz, brandMessage: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Legal Business Name</label>
                  <input type="text" value={biz.legalBusinessName || ''} onChange={(e) => setBiz({ ...biz, legalBusinessName: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">GSTIN</label>
                  <input type="text" value={biz.gstin || ''} onChange={(e) => setBiz({ ...biz, gstin: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white uppercase" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Office Address</label>
                  <input type="text" value={biz.officeAddress || ''} onChange={(e) => setBiz({ ...biz, officeAddress: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Pickup Address & PIN</label>
                  <input type="text" value={biz.pickupAddress || ''} onChange={(e) => setBiz({ ...biz, pickupAddress: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Support Email</label>
                  <input type="email" value={biz.supportEmail || ''} onChange={(e) => setBiz({ ...biz, supportEmail: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">WhatsApp Number (with country code)</label>
                  <input type="text" placeholder="919820000001" value={biz.whatsappNumber || ''} onChange={(e) => setBiz({ ...biz, whatsappNumber: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
                </div>
              </div>
              <button type="submit" className="px-6 py-3 rounded-md bg-[#FF5100] text-black font-extrabold uppercase">
                Save Business Settings
              </button>
            </form>
          )}

          {(tab === 'products' || tab === 'inventory' || tab === 'size-charts') && (
            <AdminCatalogPanels activeTab={tab} />
          )}

          {(tab === 'theme' || tab === 'media' || tab === 'pages' || tab === 'marketing') && (
            <AdminCmsPanels activeTab={tab} />
          )}

          {(tab === 'orders' || tab === 'customers' || tab === 'registration-fields' || tab === 'settings' || tab === 'controls') && (
            <AdminOpsPanels activeTab={tab} />
          )}
        </div>
      </div>
    </div>
  );
}
