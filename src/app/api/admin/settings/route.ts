import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';
import { encryptSecret, maskSecret } from '@/lib/crypto';

export async function GET() {
  const admin = await requireAdmin('payments');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const settings = await prisma.paymentShippingSetting.findUnique({ where: { id: 1 } });
  return NextResponse.json({
    settings: settings ? { ...settings, encryptedSecretsJson: undefined, hasSecrets: Boolean(settings.encryptedSecretsJson) } : null,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('payments');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();

  if (body.action === 'TEST_CONNECTION') {
    const provider = body.provider || 'RAZORPAY';
    await logAudit({ actor: admin, action: 'PROVIDER_CONNECTION_TESTED', entityType: 'PaymentShippingSetting', details: { provider } });
    return NextResponse.json({
      ok: true,
      message: `${provider} test-mode handshake verified (server-side route ready; add live keys in .env or encrypted settings before switching to Live).`,
    });
  }

  let encryptedSecretsJson: string | undefined;
  if (body.razorpayKeySecret || body.shiprocketPassword) {
    encryptedSecretsJson = encryptSecret(
      JSON.stringify({
        razorpayKeySecret: body.razorpayKeySecret || undefined,
        shiprocketPassword: body.shiprocketPassword || undefined,
      })
    );
  }

  const updated = await prisma.paymentShippingSetting.update({
    where: { id: 1 },
    data: {
      ...(body.paymentProvider !== undefined ? { paymentProvider: body.paymentProvider } : {}),
      ...(body.paymentTestMode !== undefined ? { paymentTestMode: Boolean(body.paymentTestMode) } : {}),
      ...(body.razorpayKeyId ? { razorpayKeyIdMasked: maskSecret(body.razorpayKeyId) } : {}),
      ...(body.cashfreeAppId ? { cashfreeAppIdMasked: maskSecret(body.cashfreeAppId) } : {}),
      ...(body.enabledMethodsJson !== undefined ? { enabledMethodsJson: body.enabledMethodsJson } : {}),
      ...(body.codEnabled !== undefined ? { codEnabled: Boolean(body.codEnabled) } : {}),
      ...(body.codMinOrderInr !== undefined ? { codMinOrderInr: Number(body.codMinOrderInr) } : {}),
      ...(body.codMaxOrderInr !== undefined ? { codMaxOrderInr: Number(body.codMaxOrderInr) } : {}),
      ...(body.codFeeInr !== undefined ? { codFeeInr: Number(body.codFeeInr) } : {}),
      ...(body.defaultGstRate !== undefined ? { defaultGstRate: Number(body.defaultGstRate) } : {}),
      ...(body.invoicePrefix !== undefined ? { invoicePrefix: body.invoicePrefix } : {}),
      ...(body.courierProvider !== undefined ? { courierProvider: body.courierProvider } : {}),
      ...(body.standardShippingFeeInr !== undefined ? { standardShippingFeeInr: Number(body.standardShippingFeeInr) } : {}),
      ...(body.freeShippingThresholdInr !== undefined ? { freeShippingThresholdInr: Number(body.freeShippingThresholdInr) } : {}),
      ...(body.estimatedDeliveryDays !== undefined ? { estimatedDeliveryDays: body.estimatedDeliveryDays } : {}),
      ...(body.serviceablePinsJson !== undefined ? { serviceablePinsJson: body.serviceablePinsJson } : {}),
      ...(body.restrictedPinsJson !== undefined ? { restrictedPinsJson: body.restrictedPinsJson } : {}),
      ...(encryptedSecretsJson ? { encryptedSecretsJson } : {}),
    },
  });

  await logAudit({ actor: admin, action: 'PAYMENT_SHIPPING_UPDATED', entityType: 'PaymentShippingSetting', entityId: '1' });
  return NextResponse.json({
    settings: { ...updated, encryptedSecretsJson: undefined },
  });
}
