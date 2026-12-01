import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashToken } from '@/lib/crypto';
import { getCurrentUser } from '@/lib/auth';

const schema = z.object({
  channel: z.enum(['MOBILE', 'EMAIL']),
  code: z.string().trim().length(6),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid verification code format' }, { status: 400 });
  }

  const target = parsed.data.channel === 'EMAIL' ? user.email : user.mobile;
  const purpose = parsed.data.channel === 'EMAIL' ? 'VERIFY_EMAIL' : 'VERIFY_MOBILE';
  if (!target) {
    return NextResponse.json({ error: 'No contact found to verify' }, { status: 400 });
  }

  const otpRec = await prisma.otpCode.findFirst({
    where: { target, purpose, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRec || otpRec.codeHash !== hashToken(parsed.data.code)) {
    return NextResponse.json({ error: 'Invalid or expired verification code' }, { status: 401 });
  }

  await prisma.$transaction([
    prisma.otpCode.update({ where: { id: otpRec.id }, data: { usedAt: new Date() } }),
    prisma.user.update({
      where: { id: user.id },
      data: parsed.data.channel === 'EMAIL' ? { emailVerified: true } : { mobileVerified: true },
    }),
  ]);

  return NextResponse.json({ verified: true, channel: parsed.data.channel });
}
