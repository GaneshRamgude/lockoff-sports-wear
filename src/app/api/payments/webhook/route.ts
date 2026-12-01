import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyHmacSignature } from '@/lib/crypto';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || req.headers.get('x-webhook-signature') || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

  if (webhookSecret && !verifyHmacSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const gatewayOrderId = String(payload.gatewayOrderId || '');
  const gatewayPaymentId = String(payload.gatewayPaymentId || '');
  const event = String(payload.event || 'payment.captured');

  if (!gatewayOrderId) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const payment = await prisma.payment.findFirst({ where: { gatewayOrderId } });
  if (!payment) return NextResponse.json({ received: true, unknownOrder: true });

  // Idempotent: already captured
  if (payment.status === 'CAPTURED') {
    return NextResponse.json({ received: true, deduplicated: true });
  }

  if (event === 'payment.captured') {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'CAPTURED', gatewayPaymentId: gatewayPaymentId || payment.gatewayPaymentId, rawPayloadJson: rawBody },
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: 'PAID', status: 'PAYMENT_VERIFIED' },
      }),
    ]);
  }

  return NextResponse.json({ received: true });
}
