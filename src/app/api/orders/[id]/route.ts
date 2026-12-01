import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  const orderNumberParam = req.nextUrl.searchParams.get('by') === 'number';

  const order = await prisma.order.findUnique({
    where: orderNumberParam ? { orderNumber: id } : { id },
    include: {
      items: true,
      payments: true,
      shipment: true,
      invoice: true,
      returnRequests: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  // Allow owner or matching guest query email/mobile for public tracking
  const guestEmail = req.nextUrl.searchParams.get('email')?.toLowerCase();
  const isOwner = user && (order.userId === user.id || user.role !== 'CUSTOMER');
  const isMatchingGuest = guestEmail && order.guestEmail?.toLowerCase() === guestEmail;

  if (!isOwner && !isMatchingGuest && !orderNumberParam) {
    return NextResponse.json({ error: 'Unauthorized to view this order' }, { status: 403 });
  }

  return NextResponse.json({ order });
}
