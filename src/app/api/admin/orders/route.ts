import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('orders:read');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [orders, tickets] = await Promise.all([
    prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true, customerCode: true } },
        items: true,
        payments: true,
        shipment: true,
        invoice: true,
        returnRequests: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);

  return NextResponse.json({ orders, tickets });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();

  if (body.kind === 'TICKET_REPLY') {
    const admin = await requireAdmin('tickets');
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const ticket = await prisma.supportTicket.update({
      where: { id: body.id },
      data: { status: body.status || 'RESOLVED', adminReply: body.adminReply },
    });
    await logAudit({ actor: admin, action: 'SUPPORT_TICKET_UPDATED', entityType: 'SupportTicket', entityId: ticket.id });
    return NextResponse.json({ ticket });
  }

  if (body.kind === 'RETURN_UPDATE') {
    const admin = await requireAdmin('returns');
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const ret = await prisma.returnRequest.update({
      where: { id: body.id },
      data: { status: body.status, adminNotes: body.adminNotes },
    });
    if (body.status === 'REFUNDED') {
      await prisma.order.update({
        where: { id: ret.orderId },
        data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' },
      });
    }
    await logAudit({ actor: admin, action: 'RETURN_REQUEST_UPDATED', entityType: 'ReturnRequest', entityId: ret.id, details: { status: body.status } });
    return NextResponse.json({ returnRequest: ret });
  }

  const admin = await requireAdmin('orders');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { orderId, status, awbCode, courierName, trackingUrl, generateTestLabel } = body;
  if (!orderId) return NextResponse.json({ error: 'orderId required' }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  if (status) {
    await prisma.order.update({ where: { id: orderId }, data: { status } });
  }

  if (generateTestLabel || awbCode || courierName || status) {
    const awb = awbCode || (generateTestLabel ? `SR-TEST-${Date.now().toString().slice(-7)}` : undefined);
    await prisma.shipment.upsert({
      where: { orderId },
      update: {
        ...(awb ? { awbCode: awb } : {}),
        ...(courierName ? { courierName } : generateTestLabel ? { courierName: 'Shiprocket Test Surface' } : {}),
        ...(trackingUrl ? { trackingUrl } : awb ? { trackingUrl: `/track?order=${order.orderNumber}` } : {}),
        ...(status === 'SHIPPED' ? { status: 'IN_TRANSIT', shippedAt: new Date() } : {}),
        ...(status === 'OUT_FOR_DELIVERY' ? { status: 'OUT_FOR_DELIVERY' } : {}),
        ...(status === 'DELIVERED' ? { status: 'DELIVERED', deliveredAt: new Date() } : {}),
        ...(generateTestLabel ? { status: 'LABEL_GENERATED' } : {}),
      },
      create: {
        orderId,
        awbCode: awb || null,
        courierName: courierName || 'Shiprocket Test Surface',
        status: 'LABEL_GENERATED',
      },
    });
  }

  await logAudit({ actor: admin, action: 'ORDER_UPDATED', entityType: 'Order', entityId: orderId, details: { status, generateTestLabel } });
  return NextResponse.json({ updated: true });
}
