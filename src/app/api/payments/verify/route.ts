import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyHmacSignature } from '@/lib/crypto';

const verifySchema = z.object({
  orderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1),
  gatewayOrderId: z.string().optional(),
  signature: z.string().optional(),
  simulateOutcome: z.enum(['SUCCESS', 'FAILED']).default('SUCCESS'),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid payment verification payload' }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    include: { payments: true, items: true },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  // Idempotent guard: already paid
  if (order.paymentStatus === 'PAID') {
    return NextResponse.json({ verified: true, order, deduplicated: true });
  }

  const payShip = await prisma.paymentShippingSetting.findUnique({ where: { id: 1 } });
  const isTestMode = payShip?.paymentTestMode ?? true;

  if (!isTestMode) {
    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!secret || !parsed.data.signature || !parsed.data.gatewayOrderId) {
      return NextResponse.json({ error: 'Missing live gateway signature' }, { status: 400 });
    }
    const valid = verifyHmacSignature(
      `${parsed.data.gatewayOrderId}|${parsed.data.gatewayPaymentId}`,
      parsed.data.signature,
      secret
    );
    if (!valid) {
      return NextResponse.json({ error: 'Payment signature mismatch' }, { status: 400 });
    }
  }

  if (parsed.data.simulateOutcome === 'FAILED') {
    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId: order.id },
        data: { status: 'FAILED', gatewayPaymentId: parsed.data.gatewayPaymentId },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
      });
      // Release stock on failed payment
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
              reason: 'RELEASE',
              referenceId: order.orderNumber,
              note: 'Payment failed — stock released',
            },
          });
        }
      }
    });
    return NextResponse.json({ verified: false, error: 'Payment failed; stock released.' }, { status: 402 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { orderId: order.id },
      data: {
        status: 'CAPTURED',
        gatewayPaymentId: parsed.data.gatewayPaymentId,
        signature: parsed.data.signature || 'test-mode-verified',
      },
    });
    const updOrder = await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'PAID', status: 'PAYMENT_VERIFIED' },
    });
    // Award loyalty points (1 point per ₹100 spent)
    if (order.userId) {
      const pts = Math.max(10, Math.floor(order.totalInr / 100));
      const acc = await tx.loyaltyAccount.findUnique({ where: { userId: order.userId } });
      if (acc) {
        await tx.loyaltyAccount.update({
          where: { id: acc.id },
          data: { pointsBalance: { increment: pts }, lifetimeEarned: { increment: pts } },
        });
        await tx.loyaltyTransaction.create({
          data: { accountId: acc.id, delta: pts, reason: `Order ${order.orderNumber}` },
        });
      }
    }
    return updOrder;
  });

  return NextResponse.json({ verified: true, order: updated });
}
