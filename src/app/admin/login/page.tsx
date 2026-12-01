'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock } from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

export default function AdminLoginPage() {
  const router = useRouter();
  const { notify, refreshUser } = useStorefront();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [mfaHint, setMfaHint] = useState('');
  const [loading, setLoading] = useState(false);

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'password', email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Invalid admin credentials', 'error');
        return;
      }
      if (!data.mfaRequired) {
        notify('This account does not have Super Admin / Staff privileges.', 'error');
        return;
      }
      setMfaHint(data.testMfaHint || 'Enter your 6-digit MFA code');
      setStep('mfa');
    } finally {
      setLoading(false);
    }
  };

  const submitMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Invalid MFA code', 'error');
        return;
      }
      await refreshUser();
      notify('Super Admin session verified!', 'success');
      router.push('/admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-[#121212] border border-[#B6FF00]/30 p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#B6FF00]/15 border border-[#B6FF00] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-[#B6FF00]" />
          </div>
          <h1 className="font-display text-3xl uppercase">Super Admin CMS</h1>
          <p className="text-xs text-zinc-400">
            Protected owner & staff portal • Mandatory MFA enforced
          </p>
        </div>

        {step === 'credentials' ? (
          <form onSubmit={submitCredentials} className="space-y-4 text-xs">
            <div>
              <label className="block text-zinc-300 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-md bg-[#B6FF00] text-black text-xs font-extrabold uppercase tracking-wider"
            >
              {loading ? 'Verifying...' : 'Continue to MFA'}
            </button>
          </form>
        ) : (
          <form onSubmit={submitMfa} className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-[#B6FF00]/10 border border-[#B6FF00]/40 text-[#B6FF00] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{mfaHint}</span>
            </div>
            <div>
              <label className="block text-zinc-300 mb-1">6-Digit MFA Verification Code</label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="w-full rounded-md bg-black border border-white/20 px-3 py-3 text-center text-lg font-mono tracking-widest text-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-wider"
            >
              {loading ? 'Confirming...' : 'Verify MFA & Enter CMS'}
            </button>
          </form>
        )}

        <div className="p-3 rounded-xl bg-black/60 border border-white/10 text-[11px] text-zinc-400 space-y-1">
          <p className="font-bold text-zinc-300">Initial Owner Super Admin (Change before Live):</p>
          <p className="font-mono">admin@lockoff.in / LockoffAdmin@2026 • MFA: 123456</p>
        </div>
      </div>
    </div>
  );
}
