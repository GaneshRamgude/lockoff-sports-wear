'use client';

import React, { useEffect, useState } from 'react';
import { useStorefront } from '@/components/StorefrontProvider';
import { ADMIN_ROLES, ROLE_LABELS } from '@/lib/rbac';

export function AdminOpsPanels({
  activeTab,
}: {
  activeTab: 'orders' | 'customers' | 'registration-fields' | 'settings' | 'controls';
}) {
  const { notify } = useStorefront();

  // Orders & Tickets
  const [orders, setOrders] = useState<Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalInr: number;
    isTestOrder: boolean;
    createdAt: string;
    user?: { name: string; email: string } | null;
    shipment?: { awbCode: string | null; courierName: string | null } | null;
    returnRequests: Array<{ id: string; type: string; reason: string; status: string }>;
  }>>([]);
  const [tickets, setTickets] = useState<Array<{ id: string; ticketNumber: string; email: string; subject: string; message: string; status: string; adminReply: string | null }>>([]);

  // Customers
  const [customers, setCustomers] = useState<Array<{
    id: string;
    customerCode: string;
    name: string;
    email: string;
    mobile: string | null;
    status: string;
    loyaltyAccount?: { pointsBalance: number } | null;
    _count: { orders: number };
  }>>([]);
  const [custQuery, setCustQuery] = useState('');

  // Registration fields
  const [regFields, setRegFields] = useState<Array<{
    id: string;
    key: string;
    label: string;
    fieldType: string;
    step: number;
    requirement: string;
    isCore: boolean;
  }>>([]);
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');

  // Payment & Shipping settings
  const [settings, setSettings] = useState<{
    paymentProvider: string;
    paymentTestMode: boolean;
    codEnabled: boolean;
    codFeeInr: number;
    standardShippingFeeInr: number;
    freeShippingThresholdInr: number;
    estimatedDeliveryDays: string;
    courierProvider: string;
  } | null>(null);

  // Controls
  const [flags, setFlags] = useState<Array<{ key: string; label: string; description: string; enabled: boolean; dependsOnKey: string | null }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string; email: string; role: string; status: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; actorEmail: string | null; actorRole: string | null; action: string; entityType: string; createdAt: string }>>([]);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('PRODUCT_MANAGER');

  const load = async () => {
    if (activeTab === 'orders') {
      const r = await fetch('/api/admin/orders');
      if (r.ok) {
        const d = await r.json();
        setOrders(d.orders || []);
        setTickets(d.tickets || []);
      }
    } else if (activeTab === 'customers') {
      const r = await fetch(`/api/admin/customers?q=${encodeURIComponent(custQuery)}`);
      if (r.ok) setCustomers((await r.json()).customers || []);
    } else if (activeTab === 'registration-fields') {
      const r = await fetch('/api/admin/registration-fields');
      if (r.ok) setRegFields((await r.json()).fields || []);
    } else if (activeTab === 'settings') {
      const r = await fetch('/api/admin/settings');
      if (r.ok) setSettings((await r.json()).settings);
    } else if (activeTab === 'controls') {
      const r = await fetch('/api/admin/controls');
      if (r.ok) {
        const d = await r.json();
        setFlags(d.flags || []);
        setStaff(d.staff || []);
        setAuditLogs(d.auditLogs || []);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  if (activeTab === 'orders') {
    return (
      <div className="space-y-8 text-xs">
        <h2 className="text-xl font-bold">Orders, Fulfilment & Returns</h2>
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="text-zinc-400">No orders placed yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono font-bold text-sm text-white">{o.orderNumber}</span>
                    {o.isTestOrder && <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">TEST</span>}
                    <p className="text-zinc-400 mt-0.5">{o.user?.name || 'Guest'} ({o.user?.email || 'guest'}) • {o.paymentMethod} ({o.paymentStatus})</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#B6FF00]">₹{o.totalInr.toLocaleString('en-IN')}</span>
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await fetch('/api/admin/orders', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ orderId: o.id, status: e.target.value }),
                        });
                        await load();
                        notify('Order status updated!', 'success');
                      }}
                      className="rounded bg-black border border-white/20 px-2 py-1 text-white"
                    >
                      {['PLACED', 'PAYMENT_VERIFIED', 'COD_APPROVED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUNDED'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/orders', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ orderId: o.id, generateTestLabel: true }),
                        });
                        await load();
                        notify('Shiprocket test AWB & label generated!', 'success');
                      }}
                      className="px-3 py-1 rounded bg-[#FF5100] text-black font-bold uppercase"
                    >
                      {o.shipment?.awbCode ? `AWB: ${o.shipment.awbCode}` : 'Generate Label'}
                    </button>
                  </div>
                </div>
                {o.returnRequests.map((rr) => (
                  <div key={rr.id} className="p-2.5 rounded bg-black/50 border border-amber-500/30 flex items-center justify-between">
                    <span><strong>{rr.type}:</strong> {rr.reason} ({rr.status})</span>
                    {rr.status === 'REQUESTED' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch('/api/admin/orders', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ kind: 'RETURN_UPDATE', id: rr.id, status: 'REFUNDED', adminNotes: 'Approved & refunded' }),
                          });
                          await load();
                        }}
                        className="px-2.5 py-1 rounded bg-[#B6FF00] text-black font-bold"
                      >
                        Approve & Refund
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="space-y-3 pt-4 border-t border-white/10">
          <h3 className="text-base font-bold">Support Tickets ({tickets.length})</h3>
          {tickets.map((t) => (
            <div key={t.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-white">{t.ticketNumber} — {t.subject} ({t.status})</p>
                <p className="text-zinc-400">{t.email}: {t.message}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const reply = prompt('Enter admin reply:', t.adminReply || 'Resolved by LOCKOFF Support.');
                  if (!reply) return;
                  await fetch('/api/admin/orders', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'TICKET_REPLY', id: t.id, status: 'RESOLVED', adminReply: reply }),
                  });
                  await load();
                }}
                className="px-3 py-1.5 rounded bg-white/10 text-white font-bold hover:bg-white/20"
              >
                Reply & Resolve
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'customers') {
    return (
      <div className="space-y-6 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Customers & Audited Loyalty</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="flex gap-2"
          >
            <input type="text" placeholder="Search ID, name, email, mobile..." value={custQuery} onChange={(e) => setCustQuery(e.target.value)} className="rounded bg-black border border-white/20 px-3 py-1.5 text-white" />
            <button type="submit" className="px-3 py-1.5 rounded bg-[#FF5100] text-black font-bold">Search</button>
          </form>
        </div>

        <div className="space-y-2">
          {customers.map((c) => (
            <div key={c.id} className="p-4 rounded-xl bg-[#181818] border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-white">{c.name} <span className="font-mono text-zinc-400">({c.customerCode})</span></p>
                <p className="text-zinc-400">{c.email} • {c.mobile || 'No mobile'} • Orders: {c._count.orders} • Points: <strong className="text-[#B6FF00]">{c.loyaltyAccount?.pointsBalance ?? 0}</strong></p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const reason = prompt('Reason for +50 loyalty bonus:') || 'Goodwill credit';
                    await fetch('/api/admin/customers', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ userId: c.id, action: 'ADJUST_LOYALTY', pointsDelta: 50, reason }),
                    });
                    await load();
                    notify('Loyalty points adjusted & audited', 'success');
                  }}
                  className="px-3 py-1 rounded bg-[#B6FF00]/20 text-[#B6FF00] font-bold"
                >
                  +50 Pts
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const next = c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                    await fetch('/api/admin/customers', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ userId: c.id, action: 'SET_STATUS', status: next }),
                    });
                    await load();
                  }}
                  className="px-3 py-1 rounded border border-white/20 text-zinc-300"
                >
                  {c.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'registration-fields') {
    return (
      <div className="space-y-6 text-xs">
        <div>
          <h2 className="text-xl font-bold">Registration Field Builder</h2>
          <p className="text-zinc-400">Set fields to REQUIRED, OPTIONAL, or HIDDEN. Core identity fields are protected.</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/admin/registration-fields', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ key: newFieldKey, label: newFieldLabel, fieldType: 'TEXT', step: 3, requirement: 'OPTIONAL' }),
            });
            if (res.ok) {
              setNewFieldKey('');
              setNewFieldLabel('');
              await load();
              notify('Custom registration field added!', 'success');
            }
          }}
          className="p-4 rounded-xl bg-[#181818] border border-white/10 flex flex-wrap gap-2"
        >
          <input type="text" required placeholder="field_key" value={newFieldKey} onChange={(e) => setNewFieldKey(e.target.value)} className="rounded bg-black border border-white/20 px-3 py-2 text-white font-mono" />
          <input type="text" required placeholder="Display Label (e.g. Home Gym Name)" value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)} className="flex-1 rounded bg-black border border-white/20 px-3 py-2 text-white" />
          <button type="submit" className="px-4 py-2 rounded bg-[#FF5100] text-black font-bold uppercase">+ Add Field</button>
        </form>

        <div className="space-y-2">
          {regFields.map((f) => (
            <div key={f.id} className="p-3 rounded-xl bg-[#181818] border border-white/10 flex items-center justify-between">
              <div>
                <span className="font-bold text-white">{f.label}</span>
                <span className="ml-2 font-mono text-zinc-500">({f.key} • Step {f.step})</span>
                {f.isCore && <span className="ml-2 text-[10px] text-[#B6FF00] uppercase">Core Protected</span>}
              </div>
              <select
                value={f.requirement}
                onChange={async (e) => {
                  const res = await fetch('/api/admin/registration-fields', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: f.id, requirement: e.target.value }),
                  });
                  const d = await res.json();
                  if (!res.ok) notify(d.error || 'Protected', 'error');
                  else await load();
                }}
                className="rounded bg-black border border-white/20 px-2 py-1 text-white"
              >
                <option value="REQUIRED">REQUIRED</option>
                <option value="OPTIONAL">OPTIONAL</option>
                <option value="HIDDEN" disabled={f.isCore}>HIDDEN</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'settings' && settings) {
    return (
      <div className="space-y-6 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Payment & Shipping Settings</h2>
          <button
            type="button"
            onClick={async () => {
              const r = await fetch('/api/admin/settings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'TEST_CONNECTION', provider: settings.paymentProvider }),
              });
              const d = await r.json();
              notify(d.message, 'info');
            }}
            className="px-4 py-2 rounded border border-[#B6FF00] text-[#B6FF00] font-bold uppercase"
          >
            Test Gateway Connection
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch('/api/admin/settings', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(settings),
            });
            notify('Payment & Shipping settings saved!', 'success');
          }}
          className="p-5 rounded-xl bg-[#181818] border border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-zinc-400 mb-1">Payment Provider</label>
            <select value={settings.paymentProvider} onChange={(e) => setSettings({ ...settings, paymentProvider: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white">
              <option value="RAZORPAY">Razorpay</option>
              <option value="CASHFREE">Cashfree</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Courier Provider</label>
            <select value={settings.courierProvider} onChange={(e) => setSettings({ ...settings, courierProvider: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white">
              <option value="SHIPROCKET">Shiprocket</option>
              <option value="MANUAL">Manual Courier</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Standard Shipping Fee (₹)</label>
            <input type="number" value={settings.standardShippingFeeInr} onChange={(e) => setSettings({ ...settings, standardShippingFeeInr: Number(e.target.value) })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Free Shipping Threshold (₹)</label>
            <input type="number" value={settings.freeShippingThresholdInr} onChange={(e) => setSettings({ ...settings, freeShippingThresholdInr: Number(e.target.value) })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">COD Fee (₹)</label>
            <input type="number" value={settings.codFeeInr} onChange={(e) => setSettings({ ...settings, codFeeInr: Number(e.target.value) })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Delivery Estimate</label>
            <input type="text" value={settings.estimatedDeliveryDays} onChange={(e) => setSettings({ ...settings, estimatedDeliveryDays: e.target.value })} className="w-full rounded bg-black border border-white/20 px-3 py-2 text-white" />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.paymentTestMode} onChange={(e) => setSettings({ ...settings, paymentTestMode: e.target.checked })} className="accent-[#B6FF00]" />
            <span>Payment Test Mode Active</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.codEnabled} onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })} className="accent-[#FF5100]" />
            <span>COD Enabled</span>
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2.5 rounded bg-[#FF5100] text-black font-extrabold uppercase">
              Save Payment & Shipping Config
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Controls: Feature Flags, RBAC Staff, Audit Logs
  return (
    <div className="space-y-8 text-xs">
      <div>
        <h2 className="text-xl font-bold mb-3">Feature Flags (Dependency Checked)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {flags.map((f) => (
            <label key={f.key} className="p-3.5 rounded-xl bg-[#181818] border border-white/10 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-bold text-white">{f.label}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{f.description}</p>
                {f.dependsOnKey && <p className="text-[10px] text-amber-300 mt-0.5">Requires: {f.dependsOnKey}</p>}
              </div>
              <input
                type="checkbox"
                checked={f.enabled}
                onChange={async (e) => {
                  const r = await fetch('/api/admin/controls', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'TOGGLE_FLAG', key: f.key, enabled: e.target.checked }),
                  });
                  const d = await r.json();
                  if (!r.ok) notify(d.error || 'Dependency blocked', 'error');
                  else {
                    await load();
                    notify(`${f.label} ${e.target.checked ? 'enabled' : 'disabled'}`, 'info');
                  }
                }}
                className="mt-1 accent-[#B6FF00]"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-4">
          <h3 className="text-base font-bold">Admin Staff & RBAC Roles (9 Roles)</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch('/api/admin/controls', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ kind: 'CREATE_STAFF', name: staffName, email: staffEmail, role: staffRole }),
              });
              if (r.ok) {
                setStaffName('');
                setStaffEmail('');
                await load();
                notify('Staff admin created (default MFA test code: 123456)', 'success');
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
          >
            <input type="text" required placeholder="Staff Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="rounded bg-black border border-white/20 px-2.5 py-2 text-white" />
            <input type="email" required placeholder="Email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="rounded bg-black border border-white/20 px-2.5 py-2 text-white" />
            <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="rounded bg-black border border-white/20 px-2 py-2 text-white">
              {ADMIN_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <button type="submit" className="sm:col-span-3 py-2 rounded bg-[#B6FF00] text-black font-bold uppercase">
              + Add Staff Member
            </button>
          </form>

          <div className="space-y-2">
            {staff.map((st) => (
              <div key={st.id} className="p-2.5 rounded bg-black/50 border border-white/10 flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">{st.name}</p>
                  <p className="text-zinc-400">{st.email}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#FF5100]/20 text-[#FF5100] font-bold">{st.role}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-3">
          <h3 className="text-base font-bold">Immutable Audit Log (Latest 80)</h3>
          <div className="max-h-72 overflow-y-auto space-y-1.5">
            {auditLogs.map((al) => (
              <div key={al.id} className="p-2 rounded bg-black/60 border border-white/10 flex justify-between gap-2">
                <span><strong className="text-[#B6FF00]">{al.action}</strong> • {al.entityType} • {al.actorEmail || 'system'}</span>
                <span className="text-zinc-500 shrink-0">{new Date(al.createdAt).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
