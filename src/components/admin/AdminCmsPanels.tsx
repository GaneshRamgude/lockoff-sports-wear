'use client';

import React, { useEffect, useState } from 'react';
import { useStorefront } from '@/components/StorefrontProvider';
import { DEFAULT_THEME_CONFIG, parseThemeConfig, ThemeConfig } from '@/lib/theme-defaults';

export function AdminCmsPanels({ activeTab }: { activeTab: 'theme' | 'media' | 'pages' | 'marketing' }) {
  const { notify } = useStorefront();

  // Theme state
  const [versions, setVersions] = useState<Array<{ id: string; version: number; name: string; status: string; configJson: string }>>([]);
  const [themeCfg, setThemeCfg] = useState<ThemeConfig>(DEFAULT_THEME_CONFIG);

  // Media state
  const [assets, setAssets] = useState<Array<{ id: string; filename: string; url: string; folder: string; mimeType: string; altText: string }>>([]);

  // Pages state
  const [pages, setPages] = useState<Array<{ id: string; slug: string; title: string; category: string; status: string; contentMarkdown: string; effectiveDate: string | null; grievanceContact: string | null; version: number }>>([]);
  const [selectedPageId, setSelectedPageId] = useState('');

  // Marketing state
  const [coupons, setCoupons] = useState<Array<{ id: string; code: string; type: string; value: number; usedCount: number; active: boolean; creatorName: string | null }>>([]);
  const [reviews, setReviews] = useState<Array<{ id: string; authorName: string; rating: number; title: string; status: string; product: { name: string } }>>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: string; email: string; consentedAt: string }>>([]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState('15');
  const [newBlogTitle, setNewBlogTitle] = useState('');
  const [newBlogBody, setNewBlogBody] = useState('');

  const load = async () => {
    if (activeTab === 'theme') {
      const r = await fetch('/api/admin/theme');
      if (r.ok) {
        const d = await r.json();
        setVersions(d.versions || []);
        const pub = (d.versions || []).find((v: { status: string }) => v.status === 'PUBLISHED') || d.versions?.[0];
        if (pub) setThemeCfg(parseThemeConfig(pub.configJson));
      }
    } else if (activeTab === 'media') {
      const r = await fetch('/api/admin/media');
      if (r.ok) setAssets((await r.json()).assets || []);
    } else if (activeTab === 'pages') {
      const r = await fetch('/api/admin/pages');
      if (r.ok) {
        const d = await r.json();
        setPages(d.pages || []);
        if (!selectedPageId && d.pages?.[0]) setSelectedPageId(d.pages[0].id);
      }
    } else {
      const r = await fetch('/api/admin/marketing');
      if (r.ok) {
        const d = await r.json();
        setCoupons(d.coupons || []);
        setReviews(d.reviews || []);
        setSubscribers(d.subscribers || []);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  if (activeTab === 'theme') {
    return (
      <div className="space-y-6 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Visual Theme Editor</h2>
            <p className="text-zinc-400">Draft, live preview, publish to storefront, or rollback to any saved version.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/admin/theme', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name: 'Draft Edit', config: themeCfg, publish: false }),
                });
                await load();
                notify('Theme draft saved!', 'info');
              }}
              className="px-4 py-2 rounded border border-white/20 font-bold uppercase"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/admin/theme', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name: 'Published Update', config: themeCfg, publish: true }),
                });
                await load();
                notify('Theme published live to storefront!', 'success');
              }}
              className="px-4 py-2 rounded bg-[#B6FF00] text-black font-extrabold uppercase"
            >
              Publish Live
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
            <h3 className="font-bold uppercase text-[#FF5100]">Brand Colours & Fonts</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 mb-1">Electric Orange</label>
                <input type="color" value={themeCfg.colors.electricOrange} onChange={(e) => setThemeCfg({ ...themeCfg, colors: { ...themeCfg.colors, electricOrange: e.target.value } })} className="w-full h-9 rounded bg-black" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Neon Lime (Premium)</label>
                <input type="color" value={themeCfg.colors.neonLime} onChange={(e) => setThemeCfg({ ...themeCfg, colors: { ...themeCfg.colors, neonLime: e.target.value } })} className="w-full h-9 rounded bg-black" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Heading Font</label>
                <select value={themeCfg.typography.headingFont} onChange={(e) => setThemeCfg({ ...themeCfg, typography: { ...themeCfg.typography, headingFont: e.target.value as 'Anton' | 'Oswald' | 'Barlow Condensed' } })} className="w-full rounded bg-black border border-white/20 px-2 py-2 text-white">
                  <option value="Anton">Anton</option>
                  <option value="Oswald">Oswald</option>
                  <option value="Barlow Condensed">Barlow Condensed</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Body Font</label>
                <select value={themeCfg.typography.bodyFont} onChange={(e) => setThemeCfg({ ...themeCfg, typography: { ...themeCfg.typography, bodyFont: e.target.value as 'Inter' | 'Poppins' } })} className="w-full rounded bg-black border border-white/20 px-2 py-2 text-white">
                  <option value="Inter">Inter</option>
                  <option value="Poppins">Poppins</option>
                </select>
              </div>
            </div>

            <h3 className="font-bold uppercase text-[#FF5100] pt-2">Announcement & Hero</h3>
            <input
              type="text"
              value={themeCfg.announcement.text}
              onChange={(e) => setThemeCfg({ ...themeCfg, announcement: { ...themeCfg.announcement, text: e.target.value } })}
              placeholder="Announcement text"
              className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white"
            />
            <input
              type="text"
              value={themeCfg.hero.headline}
              onChange={(e) => setThemeCfg({ ...themeCfg, hero: { ...themeCfg.hero, headline: e.target.value } })}
              placeholder="Hero headline"
              className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white"
            />
            <textarea
              rows={2}
              value={themeCfg.hero.subheadline}
              onChange={(e) => setThemeCfg({ ...themeCfg, hero: { ...themeCfg.hero, subheadline: e.target.value } })}
              className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white"
            />
          </div>

          <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
            <h3 className="font-bold uppercase text-[#B6FF00]">Homepage Sections (Show / Hide / Reorder)</h3>
            <div className="space-y-2">
              {themeCfg.sections.map((s, idx) => (
                <div key={s.id} className="flex items-center justify-between p-2.5 rounded bg-black/60 border border-white/10">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={s.visible}
                      onChange={(e) => {
                        const next = [...themeCfg.sections];
                        next[idx] = { ...s, visible: e.target.checked };
                        setThemeCfg({ ...themeCfg, sections: next });
                      }}
                      className="accent-[#B6FF00]"
                    />
                    <span className="text-white font-medium">{s.label}</span>
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const next = [...themeCfg.sections];
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                        setThemeCfg({ ...themeCfg, sections: next });
                      }}
                      className="px-2 py-0.5 rounded bg-white/10 disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === themeCfg.sections.length - 1}
                      onClick={() => {
                        const next = [...themeCfg.sections];
                        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                        setThemeCfg({ ...themeCfg, sections: next });
                      }}
                      className="px-2 py-0.5 rounded bg-white/10 disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="font-bold uppercase pt-2">Version History & Rollback</h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {versions.map((v) => (
                <div key={v.id} className="flex items-center justify-between p-2 rounded bg-black/50 border border-white/10">
                  <span>v{v.version} — {v.name} ({v.status})</span>
                  {v.status !== 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/theme', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ rollbackToId: v.id }),
                        });
                        await load();
                        notify(`Rolled back to v${v.version}`, 'success');
                      }}
                      className="text-[#FF5100] font-bold hover:underline"
                    >
                      Rollback
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'media') {
    return (
      <div className="space-y-6 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Media Library</h2>
            <p className="text-zinc-400">Upload JPG/PNG/WebP/SVG/MP4. Reference checks protect active logo & product assets.</p>
          </div>
          <label className="px-4 py-2 rounded-md bg-[#FF5100] text-black font-extrabold uppercase cursor-pointer">
            + Upload Asset
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg,.mp4"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.append('file', file);
                fd.append('folder', 'uploads');
                fd.append('altText', file.name);
                const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
                const d = await res.json();
                if (res.ok) {
                  await load();
                  notify('Uploaded to Media Library!', 'success');
                } else {
                  notify(d.error || 'Upload failed', 'error');
                }
              }}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {assets.map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-[#181818] border border-white/10 space-y-2">
              <div className="h-28 bg-[#0E0E0E] rounded flex items-center justify-center p-2">
                <img src={a.url} alt={a.altText || a.filename} className="max-h-24 object-contain" />
              </div>
              <p className="font-semibold truncate text-white">{a.filename}</p>
              <p className="text-[10px] text-zinc-400 truncate">{a.url}</p>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/admin/media?id=${a.id}`, { method: 'DELETE' });
                  const d = await res.json();
                  if (!res.ok) notify(d.error || 'Cannot delete', 'error');
                  else {
                    await load();
                    notify('Asset deleted', 'info');
                  }
                }}
                className="text-red-400 hover:underline"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'pages') {
    const activePage = pages.find((p) => p.id === selectedPageId) || pages[0];
    return (
      <div className="space-y-6 text-xs">
        <h2 className="text-xl font-bold">Policies & CMS Page Editor</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-1.5">
            {pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPageId(p.id)}
                className={`w-full text-left p-3 rounded-lg border flex items-center justify-between ${
                  activePage?.id === p.id ? 'border-[#FF5100] bg-[#FF5100]/15 text-white' : 'border-white/10 bg-[#181818] text-zinc-300'
                }`}
              >
                <span className="font-semibold">{p.title}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${p.status === 'PUBLISHED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {p.status}
                </span>
              </button>
            ))}
          </div>

          {activePage && (
            <div className="lg:col-span-8 p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <strong className="text-base text-white">{activePage.title} (v{activePage.version})</strong>
                <select
                  value={activePage.status}
                  onChange={async (e) => {
                    await fetch('/api/admin/pages', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ id: activePage.id, status: e.target.value }),
                    });
                    await load();
                    notify('Page status updated!', 'success');
                  }}
                  className="rounded bg-black border border-white/20 px-3 py-1.5 text-white"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                </select>
              </div>
              <textarea
                rows={12}
                key={activePage.id}
                defaultValue={activePage.contentMarkdown}
                id="cms-page-markdown"
                className="w-full rounded-lg bg-black border border-white/20 p-3 font-mono text-zinc-200"
              />
              <button
                type="button"
                onClick={async () => {
                  const el = document.getElementById('cms-page-markdown') as HTMLTextAreaElement;
                  await fetch('/api/admin/pages', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: activePage.id, contentMarkdown: el.value }),
                  });
                  await load();
                  notify('CMS page saved with version history!', 'success');
                }}
                className="px-5 py-2.5 rounded-md bg-[#B6FF00] text-black font-bold uppercase"
              >
                Save & Record Version
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Marketing CMS
  return (
    <div className="space-y-8 text-xs">
      <h2 className="text-xl font-bold">Marketing CMS (Coupons, Blog, Reviews & Subscribers)</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
          <h3 className="font-bold uppercase text-[#FF5100]">Coupons & Creator Codes</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch('/api/admin/marketing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  kind: 'COUPON',
                  data: { code: newCouponCode, type: 'PERCENT', value: Number(newCouponVal), minOrderInr: 799 },
                }),
              });
              setNewCouponCode('');
              await load();
              notify('Coupon created!', 'success');
            }}
            className="flex gap-2"
          >
            <input type="text" required placeholder="CODE (e.g. MUMBAI15)" value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} className="flex-1 rounded bg-black border border-white/20 px-3 py-2 text-white uppercase" />
            <input type="number" required placeholder="% off" value={newCouponVal} onChange={(e) => setNewCouponVal(e.target.value)} className="w-20 rounded bg-black border border-white/20 px-2 py-2 text-white" />
            <button type="submit" className="px-4 py-2 rounded bg-[#FF5100] text-black font-bold uppercase">Add</button>
          </form>
          <div className="space-y-2">
            {coupons.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-2.5 rounded bg-black/60 border border-white/10">
                <span><strong className="font-mono">{c.code}</strong> ({c.value}% off • used {c.usedCount}×)</span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/marketing', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ kind: 'COUPON_TOGGLE', id: c.id, active: !c.active }),
                    });
                    await load();
                  }}
                  className={c.active ? 'text-[#B6FF00] font-bold' : 'text-zinc-500'}
                >
                  {c.active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
          <h3 className="font-bold uppercase text-[#B6FF00]">Publish Blog Post</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch('/api/admin/marketing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  kind: 'BLOG',
                  data: {
                    title: newBlogTitle,
                    slug: newBlogTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    excerpt: newBlogBody.slice(0, 110),
                    contentMarkdown: newBlogBody,
                    status: 'PUBLISHED',
                  },
                }),
              });
              setNewBlogTitle('');
              setNewBlogBody('');
              notify('Blog post published!', 'success');
            }}
            className="space-y-2"
          >
            <input type="text" required placeholder="Article title" value={newBlogTitle} onChange={(e) => setNewBlogTitle(e.target.value)} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
            <textarea rows={3} required placeholder="Article markdown content..." value={newBlogBody} onChange={(e) => setNewBlogBody(e.target.value)} className="w-full rounded bg-black border border-white/20 p-2 text-white" />
            <button type="submit" className="px-4 py-2 rounded bg-[#B6FF00] text-black font-bold uppercase">Publish Post</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-2">
          <h3 className="font-bold uppercase">Review Moderation ({reviews.length})</h3>
          {reviews.map((r) => (
            <div key={r.id} className="flex items-center justify-between p-2.5 rounded bg-black/50 border border-white/10">
              <div>
                <p className="font-semibold text-white">{r.title} ({r.rating}★)</p>
                <p className="text-zinc-400">{r.authorName} on {r.product.name}</p>
              </div>
              <select
                value={r.status}
                onChange={async (e) => {
                  await fetch('/api/admin/marketing', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'REVIEW_STATUS', id: r.id, status: e.target.value }),
                  });
                  await load();
                }}
                className="rounded bg-black border border-white/20 px-2 py-1 text-white"
              >
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-2">
          <h3 className="font-bold uppercase">Consented Newsletter Subscribers ({subscribers.length})</h3>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {subscribers.map((s) => (
              <div key={s.id} className="flex justify-between p-2 rounded bg-black/50 border border-white/10">
                <span>{s.email}</span>
                <span className="text-zinc-500">{new Date(s.consentedAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
