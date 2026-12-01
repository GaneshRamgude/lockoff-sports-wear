import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const admin = await requireAdmin('customers:read');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const customers = await prisma.user.findMany({
    where: {
      role: 'CUSTOMER',
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { mobile: { contains: q } },
              { customerCode: { contains: q } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      customerCode: true,
      name: true,
      email: true,
      emailVerified: true,
      mobile: true,
      mobileVerified: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      addresses: true,
      preferences: true,
      consents: { orderBy: { createdAt: 'desc' }, take: 5 },
      loyaltyAccount: true,
      _count: { select: { orders: true, supportTickets: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  // Never expose password hashes or OTPs to admins (Section 11)
  return NextResponse.json({ customers });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('customers');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const { userId, action, pointsDelta, reason, status } = body;
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 });

  if (action === 'ADJUST_LOYALTY') {
    const delta = Number(pointsDelta || 0);
    if (!delta || !reason) return NextResponse.json({ error: 'pointsDelta and reason required' }, { status: 400 });

    const acc = await prisma.loyaltyAccount.upsert({
      where: { userId },
      update: {
        pointsBalance: { increment: delta },
        ...(delta > 0 ? { lifetimeEarned: { increment: delta } } : {}),
      },
      create: { userId, pointsBalance: Math.max(0, delta), lifetimeEarned: Math.max(0, delta) },
    });
    await prisma.loyaltyTransaction.create({
      data: { accountId: acc.id, delta, reason: `[Admin] ${reason}`, actorId: admin.id },
    });
    await logAudit({ actor: admin, action: 'LOYALTY_ADJUSTED', entityType: 'User', entityId: userId, details: { delta, reason } });
    return NextResponse.json({ loyaltyAccount: acc });
  }

  if (action === 'SET_STATUS' && status) {
    const updated = await prisma.user.update({ where: { id: userId }, data: { status }, select: { id: true, status: true } });
    await logAudit({ actor: admin, action: 'CUSTOMER_STATUS_UPDATED', entityType: 'User', entityId: userId, details: { status } });
    return NextResponse.json({ user: updated });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
