import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, hashToken } from '@/lib/crypto';
import { checkRateLimit, getClientIp } from '@/lib/auth';

const resetSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  otp: z.string().trim().length(6),
  newPassword: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  const ip = await getClientIp();
  if (!checkRateLimit(`reset:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid password reset input' }, { status: 400 });
  }

  const otpRec = await prisma.otpCode.findFirst({
    where: {
      target: parsed.data.email,
      purpose: 'RESET_PASSWORD',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRec || otpRec.attempts >= 5 || otpRec.codeHash !== hashToken(parsed.data.otp)) {
    if (otpRec) {
      await prisma.otpCode.update({ where: { id: otpRec.id }, data: { attempts: { increment: 1 } } });
    }
    return NextResponse.json({ error: 'Invalid or expired reset code' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.otpCode.update({ where: { id: otpRec.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(parsed.data.newPassword) } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  return NextResponse.json({ reset: true });
}
