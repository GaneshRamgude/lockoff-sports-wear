import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionContext, logAudit } from '@/lib/auth';
import { hashToken } from '@/lib/crypto';
import { isAdminRole } from '@/lib/rbac';

const mfaSchema = z.object({
  code: z.string().trim().length(6),
});

export async function POST(req: NextRequest) {
  const ctx = await getSessionContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = mfaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid 6-digit MFA code' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: ctx.user.id } });
  if (!user || !isAdminRole(user.role)) {
    return NextResponse.json({ error: 'Admin account required' }, { status: 403 });
  }

  // Accept either user's configured mfaSecret (in test mode) OR latest valid ADMIN_MFA OTP
  const otpMatch = await prisma.otpCode.findFirst({
    where: {
      target: user.email,
      purpose: 'ADMIN_MFA',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  const validViaSecret = Boolean(user.mfaSecret && parsed.data.code === user.mfaSecret);
  const validViaOtp = Boolean(otpMatch && otpMatch.codeHash === hashToken(parsed.data.code));

  if (!validViaSecret && !validViaOtp) {
    return NextResponse.json({ error: 'Invalid MFA verification code' }, { status: 401 });
  }

  if (otpMatch && validViaOtp) {
    await prisma.otpCode.update({ where: { id: otpMatch.id }, data: { usedAt: new Date() } });
  }

  await prisma.session.update({
    where: { id: ctx.sessionId },
    data: { mfaVerified: true },
  });

  await logAudit({
    actor: { id: user.id, email: user.email, role: user.role },
    action: 'ADMIN_MFA_VERIFIED',
    entityType: 'Session',
    entityId: ctx.sessionId,
  });

  return NextResponse.json({ verified: true, role: user.role });
}
