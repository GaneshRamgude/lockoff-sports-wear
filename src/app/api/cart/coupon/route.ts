import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, GUEST_CART_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { code } = await req.json();
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;

  const cart = user
    ? await prisma.cart.findFirst({ where: { userId: user.id } })
    : guestToken
      ? await prisma.cart.findUnique({ where: { guestToken } })
      : null;

  if (!cart) return NextResponse.json({ error: 'Your bag is empty' }, { status: 400 });

  if (!code || !String(code).trim()) {
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    return NextResponse.json({ cleared: true });
  }

  const normalized = String(code).trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  const now = new Date();
  if (
    !coupon ||
    !coupon.active ||
    (coupon.startsAt && coupon.startsAt > now) ||
    (coupon.endsAt && coupon.endsAt < now) ||
    (coupon.maxUses && coupon.usedCount >= coupon.maxUses)
  ) {
    return NextResponse.json({ error: 'Invalid or expired coupon code' }, { status: 400 });
  }

  if (coupon.firstOrderOnly && user) {
    const priorOrder = await prisma.order.findFirst({
      where: { userId: user.id, status: { not: 'CANCELLED' } },
    });
    if (priorOrder) {
      return NextResponse.json({ error: 'This coupon is valid on first orders only' }, { status: 400 });
    }
  }

  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: normalized } });
  return NextResponse.json({ applied: true, code: normalized, description: coupon.description });
}
