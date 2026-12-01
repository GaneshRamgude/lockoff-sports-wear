import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

const schema = z.object({
  type: z.enum(['CANCEL', 'RETURN', 'EXCHANGE']),
  reason: z.string().trim().min(5).max(500),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Reason (min 5 chars) required' }, { status: 400 });

  if (parsed.data.type === 'CANCEL') {
    if (!['PLACED', 'PAYMENT_VERIFIED', 'COD_APPROVED', 'PROCESSING'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Order has already been packed/shipped and cannot be cancelled directly. Request a return instead.' },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              delta: item.quantity,
              reason: 'RETURN',
              referenceId: order.orderNumber,
              actorId: user.id,
              note: 'Order cancelled by customer',
            },
          });
        }
      }
      await tx.returnRequest.create({
        data: {
          orderId: order.id,
          userId: user.id,
          type: 'CANCEL',
          reason: parsed.data.reason,
          status: 'APPROVED',
          refundAmountInr: order.paymentStatus === 'PAID' ? order.totalInr : 0,
        },
      });
    });

    return NextResponse.json({ cancelled: true });
  }

  if (order.status !== 'DELIVERED') {
    return NextResponse.json({ error: 'Returns/exchanges can be requested after delivery' }, { status: 409 });
  }

  const request = await prisma.returnRequest.create({
    data: {
      orderId: order.id,
      userId: user.id,
      type: parsed.data.type,
      reason: parsed.data.reason,
      status: 'REQUESTED',
      refundAmountInr: order.totalInr,
    },
  });

  await prisma.order.update({ where: { id: order.id }, data: { status: 'RETURN_REQUESTED' } });

  return NextResponse.json({ returnRequest: request }, { status: 201 });
}
