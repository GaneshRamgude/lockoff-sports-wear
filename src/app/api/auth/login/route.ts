import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyPassword, hashToken, generateNumericOtp } from '@/lib/crypto';
import { checkRateLimit, createSession, getClientIp, mergeGuestCartIntoUser, logAudit } from '@/lib/auth';
import { isAdminRole } from '@/lib/rbac';

const loginSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('password'),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
  }),
  z.object({
    mode: z.literal('otp'),
    mobile: z.string().trim().min(10),
    otp: z.string().trim().length(6),
  }),
]);

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return raw;
}

export async function POST(req: NextRequest) {
  try {
    const ip = await getClientIp();
    if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
      return NextResponse.json({ error: 'Too many login attempts. Please wait a minute.' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid credentials format' }, { status: 400 });
    }

    let user = null;
    if (parsed.data.mode === 'password') {
      user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
      if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }
    } else {
      const flag = await prisma.featureFlag.findUnique({ where: { key: 'otp_login' } });
      if (flag && !flag.enabled) {
        return NextResponse.json({ error: 'Mobile OTP login is currently disabled' }, { status: 403 });
      }
      const mobile = normalizeMobile(parsed.data.mobile);
      const otpRec = await prisma.otpCode.findFirst({
        where: {
          target: mobile,
          purpose: 'LOGIN',
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (!otpRec || otpRec.attempts >= 5 || otpRec.codeHash !== hashToken(parsed.data.otp)) {
        if (otpRec) {
          await prisma.otpCode.update({
            where: { id: otpRec.id },
            data: { attempts: { increment: 1 } },
          });
        }
        return NextResponse.json({ error: 'Invalid or expired OTP' }, { status: 401 });
      }
      await prisma.otpCode.update({ where: { id: otpRec.id }, data: { usedAt: new Date() } });
      user = await prisma.user.findUnique({ where: { mobile } });
      if (!user) {
        return NextResponse.json({ error: 'No account found for this mobile number. Please register first.' }, { status: 404 });
      }
      if (!user.mobileVerified) {
        await prisma.user.update({ where: { id: user.id }, data: { mobileVerified: true } });
      }
    }

    if (user.status === 'SUSPENDED') {
      return NextResponse.json({ error: 'Account is suspended. Contact support.' }, { status: 403 });
    }

    const adminUser = isAdminRole(user.role);
    // Admins require mandatory MFA verification before accessing /admin or /api/admin
    await createSession(user.id, !adminUser);

    if (!adminUser) {
      await mergeGuestCartIntoUser(user.id);
    } else {
      const mfaOtp = generateNumericOtp(6);
      await prisma.otpCode.create({
        data: {
          target: user.email,
          channel: 'MFA',
          codeHash: hashToken(mfaOtp),
          purpose: 'ADMIN_MFA',
          expiresAt: new Date(Date.now() + 10 * 60_000),
        },
      });
      await logAudit({
        actor: { id: user.id, email: user.email, role: user.role },
        action: 'ADMIN_LOGIN_INITIATED',
        entityType: 'Session',
        entityId: user.id,
      });
      return NextResponse.json({
        mfaRequired: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        testMfaHint: process.env.EMAIL_PROVIDER === 'mock' ? `Use test code ${user.mfaSecret || '123456'} or OTP ${mfaOtp}` : undefined,
      });
    }

    return NextResponse.json({
      mfaRequired: false,
      user: {
        id: user.id,
        customerCode: user.customerCode,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
