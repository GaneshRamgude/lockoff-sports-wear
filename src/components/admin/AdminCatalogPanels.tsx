'use client';

import React, { useEffect, useState } from 'react';
import { useStorefront } from '@/components/StorefrontProvider';

export function AdminCatalogPanels({ activeTab }: { activeTab: 'products' | 'inventory' | 'size-charts' }) {
  const { notify } = useStorefront();
  const [products, setProducts] = useState<Array<{
    id: string;
    name: string;
    slug: string;
    skuPrefix: string;
    mrpInr: number;
    sellingPriceInr: number;
    gstRatePercent: number;
    status: string;
    specsVerified: boolean;
    preOrderEnabled: boolean;
    fabricComposition: string | null;
    verifiedTechnology: string | null;
    technologyDraft: string | null;
    collection: { name: string };
    variants: Array<{ id: string; sku: string; size: string; colorName: string; stock: number }>;
  }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [collections, setCollections] = useState<Array<{ id: string; name: string }>>([]);
  const [variants, setVariants] = useState<Array<{
    id: string;
    sku: string;
    size: string;
    colorName: string;
    stock: number;
    lowStockThreshold: number;
    warehouse: string;
    product: { name: string };
  }>>([]);
  const [movements, setMovements] = useState<Array<{
    id: string;
    delta: number;
    reason: string;
    note: string | null;
    createdAt: string;
    variant: { sku: string; product: { name: string } };
  }>>([]);
  const [charts, setCharts] = useState<Array<{
    id: string;
    name: string;
    unit: string;
    fitType: string;
    tolerance: string;
    rowsJson: string;
  }>>([]);

  // New Product form
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newPrice, setNewPrice] = useState('1499');
  const [newCat, setNewCat] = useState('');
  const [newCol, setNewCol] = useState('');
  const [csvText, setCsvText] = useState('');

  const loadData = async () => {
    if (activeTab === 'products') {
      const r = await fetch('/api/admin/products');
      if (r.ok) {
        const d = await r.json();
        setProducts(d.products || []);
        setCategories(d.categories || []);
        setCollections(d.collections || []);
        if (!newCat && d.categories?.[0]) setNewCat(d.categories[0].id);
        if (!newCol && d.collections?.[0]) setNewCol(d.collections[0].id);
      }
    } else if (activeTab === 'inventory') {
      const r = await fetch('/api/admin/inventory');
      if (r.ok) {
        const d = await r.json();
        setVariants(d.variants || []);
        setMovements(d.movements || []);
      }
    } else {
      const r = await fetch('/api/admin/size-charts');
      if (r.ok) {
        const d = await r.json();
        setCharts(d.charts || []);
      }
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  if (activeTab === 'products') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Product Editor & Bulk CSV</h2>
          <a
            href="/api/admin/products/csv"
            className="px-4 py-2 rounded-md border border-white/20 text-xs font-bold uppercase hover:border-white"
          >
            Export CSV
          </a>
        </div>

        {/* Create Product */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/admin/products', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: newName,
                slug: newSlug || newName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                skuPrefix: newSku || `LCK-${Date.now().toString().slice(-4)}`,
                mrpInr: Number(newPrice) + 300,
                sellingPriceInr: Number(newPrice),
                categoryId: newCat,
                collectionId: newCol,
                status: 'DRAFT',
              }),
            });
            if (res.ok) {
              setNewName('');
              setNewSlug('');
              setNewSku('');
              await loadData();
              notify('Draft product created!', 'success');
            }
          }}
          className="p-4 rounded-xl bg-[#181818] border border-white/10 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs"
        >
          <input type="text" required placeholder="Product Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="sm:col-span-2 rounded bg-black border border-white/20 px-3 py-2 text-white" />
          <input type="text" placeholder="SKU Prefix" value={newSku} onChange={(e) => setNewSku(e.target.value)} className="rounded bg-black border border-white/20 px-3 py-2 text-white" />
          <input type="number" required placeholder="Price INR" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="rounded bg-black border border-white/20 px-3 py-2 text-white" />
          <select value={newCol} onChange={(e) => setNewCol(e.target.value)} className="rounded bg-black border border-white/20 px-2 py-2 text-white">
            {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type="submit" className="rounded bg-[#FF5100] text-black font-bold uppercase px-3 py-2">
            + Add Draft
          </button>
        </form>

        {/* Product List */}
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-sm text-white">{p.name}</span>
                  <span className="ml-2 font-mono text-zinc-400">({p.skuPrefix})</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-white/10 text-[10px] uppercase">{p.collection.name}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={p.status}
                    onChange={async (e) => {
                      await fetch('/api/admin/products', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: p.id, status: e.target.value }),
                      });
                      await loadData();
                      notify('Product status updated', 'success');
                    }}
                    className="rounded bg-black border border-white/20 px-2 py-1 text-white"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="HIDDEN">HIDDEN</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/products', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ duplicateFromId: p.id }),
                      });
                      await loadData();
                      notify('Product duplicated as Draft', 'success');
                    }}
                    className="px-2.5 py-1 rounded border border-white/20 hover:border-white"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete or safely archive ${p.name}?`)) return;
                      const res = await fetch(`/api/admin/products?id=${p.id}`, { method: 'DELETE' });
                      const d = await res.json();
                      await loadData();
                      notify(d.message || 'Product removed', 'info');
                    }}
                    className="px-2.5 py-1 rounded border border-red-500/40 text-red-400"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-white/10 items-center">
                <div>
                  <label className="text-[10px] text-zinc-400 block">Selling Price (₹)</label>
                  <input
                    type="number"
                    defaultValue={p.sellingPriceInr}
                    onBlur={async (e) => {
                      await fetch('/api/admin/products', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: p.id, sellingPriceInr: Number(e.target.value) }),
                      });
                      notify('Price saved', 'success');
                    }}
                    className="w-full rounded bg-black border border-white/15 px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block">GST %</label>
                  <input
                    type="number"
                    defaultValue={p.gstRatePercent}
                    onBlur={async (e) => {
                      await fetch('/api/admin/products', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: p.id, gstRatePercent: Number(e.target.value) }),
                      });
                    }}
                    className="w-full rounded bg-black border border-white/15 px-2 py-1 text-white"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={p.specsVerified}
                    onChange={async (e) => {
                      await fetch('/api/admin/products', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: p.id, specsVerified: e.target.checked }),
                      });
                      await loadData();
                    }}
                    className="accent-[#B6FF00]"
                  />
                  <span>Fabric Specs Verified</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={p.preOrderEnabled}
                    onChange={async (e) => {
                      await fetch('/api/admin/products', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: p.id, preOrderEnabled: e.target.checked }),
                      });
                      await loadData();
                    }}
                    className="accent-[#FF5100]"
                  />
                  <span>Pre-Order Enabled</span>
                </label>
                <div className="text-zinc-400">
                  Total Stock: <strong className="text-white">{p.variants.reduce((s, v) => s + v.stock, 0)}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bulk CSV Import */}
        <div className="p-4 rounded-xl bg-[#181818] border border-white/10 space-y-2 text-xs">
          <h3 className="font-bold">Bulk CSV Import</h3>
          <p className="text-zinc-400">Paste CSV rows (header: skuPrefix,name,slug,collectionSlug,categorySlug,gender,activity,mrpInr,sellingPriceInr,gstRatePercent,status)</p>
          <textarea
            rows={3}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded bg-black border border-white/20 p-2 font-mono text-white"
          />
          <button
            type="button"
            onClick={async () => {
              const res = await fetch('/api/admin/products/csv', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csvText }),
              });
              const d = await res.json();
              if (res.ok) {
                notify(`Imported ${d.imported} products!`, 'success');
                await loadData();
              } else {
                notify(d.error || 'Import failed', 'error');
              }
            }}
            className="px-4 py-2 rounded bg-[#B6FF00] text-black font-bold uppercase"
          >
            Import CSV
          </button>
        </div>
      </div>
    );
  }

  if (activeTab === 'inventory') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Variant Inventory & Movement Ledger</h2>
            <p className="text-xs text-zinc-400">Unknown inventory starts at 0. Seed test stock below for Maintenance/Test checkout QA.</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const res = await fetch('/api/admin/inventory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'SEED_TEST_STOCK', quantity: 10 }),
              });
              if (res.ok) {
                await loadData();
                notify('Seeded 10 test units across all variants!', 'success');
              }
            }}
            className="px-4 py-2 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase"
          >
            Seed 10 Test Units (QA)
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1A1A1A] text-zinc-400 uppercase">
              <tr>
                <th className="p-3">SKU</th>
                <th className="p-3">Product</th>
                <th className="p-3">Size / Colour</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.id} className="border-t border-white/10">
                  <td className="p-3 font-mono">{v.sku}</td>
                  <td className="p-3 font-semibold">{v.product.name}</td>
                  <td className="p-3">{v.size} • {v.colorName}</td>
                  <td className="p-3">
                    <span className={`font-bold ${v.stock === 0 ? 'text-red-400' : v.stock <= v.lowStockThreshold ? 'text-amber-300' : 'text-[#B6FF00]'}`}>
                      {v.stock}
                    </span>
                  </td>
                  <td className="p-3 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/inventory', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ variantId: v.id, delta: 5, reason: 'RESTOCK', note: 'Quick +5 restock' }),
                        });
                        await loadData();
                      }}
                      className="px-2.5 py-1 rounded bg-[#B6FF00]/20 text-[#B6FF00] font-bold"
                    >
                      +5 Restock
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/inventory', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ variantId: v.id, delta: -1, reason: 'DAMAGED', note: 'Marked 1 damaged' }),
                        });
                        await loadData();
                      }}
                      className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 font-bold"
                    >
                      -1 Damaged
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase text-zinc-300">Recent Inventory Movements</h3>
          <div className="space-y-1.5 text-xs">
            {movements.map((m) => (
              <div key={m.id} className="p-2.5 rounded bg-[#181818] border border-white/10 flex justify-between">
                <span><strong>{m.variant.sku}</strong> ({m.reason}) — {m.note}</span>
                <span className={m.delta >= 0 ? 'text-[#B6FF00]' : 'text-red-400'}>{m.delta >= 0 ? `+${m.delta}` : m.delta}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Size Charts
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Product Size Charts (XS–3XL)</h2>
      {charts.map((c) => (
        <div key={c.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 space-y-3 text-xs">
          <div className="flex justify-between">
            <strong className="text-sm text-white">{c.name}</strong>
            <span className="text-zinc-400">{c.unit} • {c.fitType} • Tolerance {c.tolerance}</span>
          </div>
          <textarea
            rows={4}
            defaultValue={c.rowsJson}
            onBlur={async (e) => {
              await fetch('/api/admin/size-charts', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: c.id, rowsJson: e.target.value }),
              });
              notify('Size chart updated!', 'success');
            }}
            className="w-full rounded bg-black border border-white/20 p-2 font-mono text-zinc-200"
          />
        </div>
      ))}
    </div>
  );
}
