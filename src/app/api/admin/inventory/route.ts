import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('inventory');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [variants, movements] = await Promise.all([
    prisma.productVariant.findMany({
      include: { product: { select: { id: true, name: true, slug: true, preOrderEnabled: true } } },
      orderBy: [{ product: { name: 'asc' } }, { colorName: 'asc' }, { size: 'asc' }],
    }),
    prisma.inventoryMovement.findMany({
      include: { variant: { include: { product: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
  ]);

  return NextResponse.json({ variants, movements });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('inventory');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();

  // Helper for Maintenance/Test mode QA: seed 10 units across all variants
  if (body.action === 'SEED_TEST_STOCK') {
    const qty = Number(body.quantity ?? 10);
    const variants = await prisma.productVariant.findMany();
    await prisma.$transaction(async (tx) => {
      for (const v of variants) {
        await tx.productVariant.update({ where: { id: v.id }, data: { stock: qty } });
        await tx.inventoryMovement.create({
          data: {
            variantId: v.id,
            delta: qty - v.stock,
            reason: 'RESTOCK',
            actorId: admin.id,
            note: 'Test stock seeded by Super Admin for Maintenance/Test QA',
          },
        });
      }
    });
    await logAudit({ actor: admin, action: 'INVENTORY_TEST_STOCK_SEEDED', entityType: 'ProductVariant', details: { qty } });
    return NextResponse.json({ updatedCount: variants.length });
  }

  const { variantId, delta, reason, note, lowStockThreshold, warehouse, supplier } = body;
  if (!variantId) return NextResponse.json({ error: 'variantId required' }, { status: 400 });

  const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

  const numDelta = Number(delta || 0);
  const nextStock = Math.max(0, variant.stock + numDelta);

  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.productVariant.update({
      where: { id: variantId },
      data: {
        stock: nextStock,
        ...(reason === 'DAMAGED' && numDelta < 0 ? { damagedStock: { increment: Math.abs(numDelta) } } : {}),
        ...(lowStockThreshold !== undefined ? { lowStockThreshold: Number(lowStockThreshold) } : {}),
        ...(warehouse !== undefined ? { warehouse } : {}),
        ...(supplier !== undefined ? { supplier } : {}),
      },
    });
    if (numDelta !== 0) {
      await tx.inventoryMovement.create({
        data: {
          variantId,
          delta: nextStock - variant.stock,
          reason: reason || 'ADJUSTMENT',
          actorId: admin.id,
          note: note || 'Manual inventory update',
        },
      });
    }
    return upd;
  });

  await logAudit({
    actor: admin,
    action: 'INVENTORY_ADJUSTED',
    entityType: 'ProductVariant',
    entityId: variantId,
    details: { sku: variant.sku, delta: numDelta, nextStock, reason },
  });

  return NextResponse.json({ variant: updated });
}
