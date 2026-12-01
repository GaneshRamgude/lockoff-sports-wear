import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('business');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const business = await prisma.businessSetting.findUnique({ where: { id: 1 } });
  return NextResponse.json({ business });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('business');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();

  // Enforce Launch Gate checks before allowing switch to LIVE mode (Section 10 & 13)
  if (body.storeMode === 'LIVE') {
    const [payShip, publishedPoliciesCount, hasStock] = await Promise.all([
      prisma.paymentShippingSetting.findUnique({ where: { id: 1 } }),
      prisma.cmsPage.count({ where: { category: 'POLICY', status: 'PUBLISHED' } }),
      prisma.productVariant.count({ where: { stock: { gt: 0 } } }),
    ]);
    const currentBiz = await prisma.businessSetting.findUnique({ where: { id: 1 } });
    const gstin = body.gstin ?? currentBiz?.gstin;
    const legalName = body.legalBusinessName ?? currentBiz?.legalBusinessName ?? '';

    const blockers: string[] = [];
    if (!gstin || legalName.includes('Pending')) blockers.push('Confirmed legal business name & GSTIN required');
    if (publishedPoliciesCount < 6) blockers.push(`All 6 legal policies must be published (${publishedPoliciesCount}/6 published)`);
    if (hasStock === 0) blockers.push('At least one product variant must have stock > 0');
    if (payShip?.paymentTestMode) blockers.push('Payment gateway must have live credentials configured (disable test mode in Settings)');

    if (blockers.length > 0 && !body.overrideChecks) {
      return NextResponse.json(
        { error: 'Launch readiness checks failed before switching to LIVE mode', blockers },
        { status: 409 }
      );
    }
  }

  const allowedFields = [
    'brandName',
    'tagline',
    'brandMessage',
    'legalBusinessName',
    'registrationDetails',
    'gstin',
    'officeAddress',
    'pickupAddress',
    'pickupPin',
    'supportEmail',
    'supportPhone',
    'whatsappNumber',
    'domain',
    'businessHours',
    'socialLinksJson',
    'logoUrl',
    'faviconUrl',
    'invoiceLogoUrl',
    'storeMode',
  ] as const;

  const updateData: Record<string, unknown> = {};
  for (const k of allowedFields) {
    if (body[k] !== undefined) updateData[k] = body[k];
  }

  const updated = await prisma.businessSetting.update({
    where: { id: 1 },
    data: updateData,
  });

  await logAudit({
    actor: admin,
    action: 'BUSINESS_SETTINGS_UPDATED',
    entityType: 'BusinessSetting',
    entityId: '1',
    details: { fields: Object.keys(updateData), storeMode: updated.storeMode },
  });

  return NextResponse.json({ business: updated });
}
