'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStorefront } from '@/components/StorefrontProvider';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { notify } = useStorefront();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sentHint, setSentHint] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: email, purpose: 'RESET_PASSWORD' }),
    });
    const data = await res.json();
    if (res.ok) {
      setSentHint(data.testOtp ? `Test reset code: ${data.testOtp}` : 'Reset code sent to your email.');
      setStep('reset');
    } else {
      notify(data.error || 'Could not send reset code', 'error');
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, newPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      notify('Password updated! Sign in with your new password.', 'success');
      router.push('/login');
    } else {
      notify(data.error || 'Reset failed', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-[#121212] border border-white/15 p-7 space-y-5">
        <h1 className="font-display text-3xl uppercase">Reset Password</h1>
        {step === 'request' ? (
          <form onSubmit={requestCode} className="space-y-4 text-xs">
            <input
              type="email"
              required
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
            />
            <button type="submit" className="w-full py-3 rounded-md bg-[#FF5100] text-black font-bold uppercase">
              Send Reset Code
            </button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className="space-y-4 text-xs">
            {sentHint && <p className="text-[#B6FF00] font-mono">{sentHint}</p>}
            <input
              type="text"
              required
              maxLength={6}
              placeholder="6-digit reset code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="New password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
            />
            <button type="submit" className="w-full py-3 rounded-md bg-[#B6FF00] text-black font-bold uppercase">
              Update Password
            </button>
          </form>
        )}
        <Link href="/login" className="block text-center text-xs text-zinc-400 underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
