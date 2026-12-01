'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStorefront } from '@/components/StorefrontProvider';

export default function LoginPage() {
  const router = useRouter();
  const { notify, refreshUser, refreshCart, config } = useStorefront();
  const [mode, setMode] = useState<'password' | 'otp'>('password');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSentHint, setOtpSentHint] = useState('');
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    const res = await fetch('/api/auth/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: mobile, purpose: 'LOGIN' }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Could not send OTP', 'error');
      return;
    }
    setOtpSentHint(data.testOtp ? `Test-mode OTP: ${data.testOtp}` : 'OTP sent to your mobile');
    notify('OTP generated!', 'success');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload =
        mode === 'password' ? { mode: 'password', email, password } : { mode: 'otp', mobile, otp };
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Sign in failed', 'error');
        return;
      }
      if (data.mfaRequired) {
        notify('Admin MFA required — redirecting to Admin MFA', 'info');
        router.push('/admin/login');
        return;
      }
      await refreshUser();
      await refreshCart();
      notify(`Welcome back, ${data.user.name}!`, 'success');
      router.push('/account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-[#121212] border border-white/15 p-7 space-y-6">
        <div className="text-center space-y-2">
          <img src="/assets/lockoff-logo.png" alt="LOCKOFF" className="h-12 mx-auto object-contain" />
          <h1 className="font-display text-3xl uppercase">Sign In</h1>
          <p className="text-xs text-zinc-400">
            New to LOCKOFF?{' '}
            <Link href="/register" className="text-[#FF5100] underline font-semibold">
              Create an account
            </Link>
          </p>
        </div>

        {/* Auth Method Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-black border border-white/10 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('password')}
            className={`py-2 rounded-md ${mode === 'password' ? 'bg-[#FF5100] text-black' : 'text-zinc-400'}`}
          >
            Email & Password
          </button>
          {config.flags.otp_login !== false && (
            <button
              type="button"
              onClick={() => setMode('otp')}
              className={`py-2 rounded-md ${mode === 'otp' ? 'bg-[#B6FF00] text-black' : 'text-zinc-400'}`}
            >
              Mobile OTP
            </button>
          )}
        </div>

        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          {mode === 'password' ? (
            <>
              <div>
                <label className="block text-zinc-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <label className="text-zinc-300">Password</label>
                  <Link href="/forgot-password" className="text-[#FF5100] hover:underline">Forgot password?</Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-zinc-300 mb-1">Mobile Number (+91)</label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="9820001001"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="flex-1 rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={sendOtp}
                    className="px-3 py-2 rounded-md bg-white/10 text-white font-bold hover:bg-white/20"
                  >
                    Send OTP
                  </button>
                </div>
                {otpSentHint && <p className="text-[#B6FF00] mt-1 font-mono">{otpSentHint}</p>}
              </div>
              <div>
                <label className="block text-zinc-300 mb-1">6-Digit OTP</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white font-mono"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-wider hover:opacity-90"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {config.flags.google_login !== false && (
          <button
            type="button"
            onClick={() =>
              notify(
                'Google OAuth is ready in .env.example — configure GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET for live OAuth.',
                'info'
              )
            }
            className="w-full py-2.5 rounded-md border border-white/20 text-xs font-semibold text-zinc-200 hover:border-white"
          >
            Continue with Google
          </button>
        )}

        <div className="p-3 rounded-xl bg-black/60 border border-white/10 text-[11px] text-zinc-400 space-y-1">
          <p className="font-bold text-zinc-300">Seeded Demo Customer:</p>
          <p className="font-mono">aarav@lockoff.in / LockoffUser@2026</p>
        </div>
      </div>
    </div>
  );
}
