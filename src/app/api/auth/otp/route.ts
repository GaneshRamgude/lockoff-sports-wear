import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateNumericOtp, hashToken } from '@/lib/crypto';
import { checkRateLimit, getClientIp } from '@/lib/auth';

const otpReqSchema = z.object({
  target: z.string().trim().min(5),
  purpose: z.enum(['LOGIN', 'VERIFY_MOBILE', 'VERIFY_EMAIL', 'RESET_PASSWORD']).default('LOGIN'),
});

function normalizeTarget(raw: string, purpose: string): { target: string; channel: 'MOBILE' | 'EMAIL' } {
  if (raw.includes('@') || purpose === 'VERIFY_EMAIL' || purpose === 'RESET_PASSWORD') {
    return { target: raw.toLowerCase(), channel: 'EMAIL' };
  }
  const digits = raw.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `+91${digits}` : digits.length === 12 && digits.startsWith('91') ? `+${digits}` : raw;
  return { target: normalized, channel: 'MOBILE' };
}

export async function POST(req: NextRequest) {
  const ip = await getClientIp();
  if (!checkRateLimit(`otp:${ip}`, 8, 60_000)) {
    return NextResponse.json({ error: 'Too many OTP requests. Please wait before retrying.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = otpReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid OTP request' }, { status: 400 });
  }

  const { target, channel } = normalizeTarget(parsed.data.target, parsed.data.purpose);
  const code = generateNumericOtp(6);

  await prisma.otpCode.create({
    data: {
      target,
      channel,
      codeHash: hashToken(code),
      purpose: parsed.data.purpose,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    },
  });

  // In mock mode, return testOtp so local QA and automated tests can verify without external SMS/email charges
  const isMock = (channel === 'MOBILE' ? process.env.OTP_PROVIDER : process.env.EMAIL_PROVIDER) !== 'live';
  return NextResponse.json({
    sent: true,
    channel,
    message: `Verification code sent to ${target}`,
    testOtp: isMock ? code : undefined,
  });
}
