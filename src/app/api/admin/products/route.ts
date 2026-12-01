import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('products:read');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [products, categories, collections, sizeCharts] = await Promise.all([
    prisma.product.findMany({
      include: {
        category: true,
        collection: true,
        sizeChart: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: [{ colorName: 'asc' }, { size: 'asc' }] },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.collection.findMany({ orderBy: { priceMinInr: 'asc' } }),
    prisma.sizeChart.findMany(),
  ]);

  return NextResponse.json({ products, categories, collections, sizeCharts });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('products');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();

  // Duplicate existing product
  if (body.duplicateFromId) {
    const src = await prisma.product.findUnique({
      where: { id: body.duplicateFromId },
      include: { images: true, variants: true },
    });
    if (!src) return NextResponse.json({ error: 'Source product not found' }, { status: 404 });
    const suffix = Date.now().toString().slice(-4);
    const copy = await prisma.product.create({
      data: {
        name: `${src.name} (Copy)`,
        slug: `${src.slug}-copy-${suffix}`,
        skuPrefix: `${src.skuPrefix}-${suffix}`,
        gender: src.gender,
        activity: src.activity,
        categoryId: src.categoryId,
        collectionId: src.collectionId,
        sizeChartId: src.sizeChartId,
        mrpInr: src.mrpInr,
        sellingPriceInr: src.sellingPriceInr,
        costPriceInr: src.costPriceInr,
        gstRatePercent: src.gstRatePercent,
        hsnCode: src.hsnCode,
        shortDescription: src.shortDescription,
        description: src.description,
        fabricComposition: src.fabricComposition,
        gsm: src.gsm,
        verifiedTechnology: src.verifiedTechnology,
        technologyDraft: src.technologyDraft,
        specsVerified: false,
        fit: src.fit,
        careInstructions: src.careInstructions,
        status: 'DRAFT',
        images: {
          create: src.images.map((i) => ({ url: i.url, altText: i.altText, angle: i.angle, sortOrder: i.sortOrder })),
        },
        variants: {
          create: src.variants.map((v) => ({
            sku: `${v.sku}-${suffix}`,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex,
            stock: 0,
          })),
        },
      },
    });
    await logAudit({ actor: admin, action: 'PRODUCT_DUPLICATED', entityType: 'Product', entityId: copy.id });
    return NextResponse.json({ product: copy }, { status: 201 });
  }

  const created = await prisma.product.create({
    data: {
      name: body.name,
      slug: body.slug,
      skuPrefix: body.skuPrefix,
      barcode: body.barcode || null,
      gender: body.gender || 'UNISEX',
      activity: body.activity || 'GYM',
      categoryId: body.categoryId,
      collectionId: body.collectionId,
      sizeChartId: body.sizeChartId || null,
      mrpInr: Number(body.mrpInr),
      sellingPriceInr: Number(body.sellingPriceInr),
      costPriceInr: body.costPriceInr ? Number(body.costPriceInr) : null,
      gstRatePercent: Number(body.gstRatePercent ?? 5),
      hsnCode: body.hsnCode || null,
      shortDescription: body.shortDescription || '',
      description: body.description || '',
      fabricComposition: body.fabricComposition || null,
      gsm: body.gsm ? Number(body.gsm) : null,
      verifiedTechnology: body.verifiedTechnology || null,
      technologyDraft: body.technologyDraft || null,
      specsVerified: Boolean(body.specsVerified),
      fit: body.fit || 'Athletic Fit',
      careInstructions: body.careInstructions || null,
      modelDetails: body.modelDetails || null,
      manufacturer: body.manufacturer || null,
      origin: body.origin || 'India',
      packageWeightGrams: Number(body.packageWeightGrams ?? 300),
      packageDimensions: body.packageDimensions || null,
      returnEligible: body.returnEligible ?? true,
      returnDays: Number(body.returnDays ?? 7),
      status: body.status || 'DRAFT',
      seoTitle: body.seoTitle || null,
      seoDescription: body.seoDescription || null,
      isFeatured: Boolean(body.isFeatured),
      isLimitedDrop: Boolean(body.isLimitedDrop),
      preOrderEnabled: Boolean(body.preOrderEnabled),
      images: body.imageUrl
        ? { create: [{ url: body.imageUrl, altText: body.name, angle: 'FRONT', sortOrder: 0 }] }
        : undefined,
      variants: {
        create: (body.sizes || ['S', 'M', 'L', 'XL']).map((sz: string) => ({
          sku: `${body.skuPrefix}-BLK-${sz}`,
          size: sz,
          colorName: body.colorName || 'Jet Black',
          colorHex: body.colorHex || '#080808',
          stock: 0,
        })),
      },
    },
  });

  await logAudit({ actor: admin, action: 'PRODUCT_CREATED', entityType: 'Product', entityId: created.id, details: { name: created.name } });
  return NextResponse.json({ product: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('products');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Product id required' }, { status: 400 });

  const updated = await prisma.product.update({
    where: { id: body.id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.mrpInr !== undefined ? { mrpInr: Number(body.mrpInr) } : {}),
      ...(body.sellingPriceInr !== undefined ? { sellingPriceInr: Number(body.sellingPriceInr) } : {}),
      ...(body.costPriceInr !== undefined ? { costPriceInr: body.costPriceInr ? Number(body.costPriceInr) : null } : {}),
      ...(body.gstRatePercent !== undefined ? { gstRatePercent: Number(body.gstRatePercent) } : {}),
      ...(body.hsnCode !== undefined ? { hsnCode: body.hsnCode } : {}),
      ...(body.gender !== undefined ? { gender: body.gender } : {}),
      ...(body.activity !== undefined ? { activity: body.activity } : {}),
      ...(body.shortDescription !== undefined ? { shortDescription: body.shortDescription } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.fabricComposition !== undefined ? { fabricComposition: body.fabricComposition } : {}),
      ...(body.gsm !== undefined ? { gsm: body.gsm ? Number(body.gsm) : null } : {}),
      ...(body.verifiedTechnology !== undefined ? { verifiedTechnology: body.verifiedTechnology } : {}),
      ...(body.technologyDraft !== undefined ? { technologyDraft: body.technologyDraft } : {}),
      ...(body.specsVerified !== undefined ? { specsVerified: Boolean(body.specsVerified) } : {}),
      ...(body.fit !== undefined ? { fit: body.fit } : {}),
      ...(body.careInstructions !== undefined ? { careInstructions: body.careInstructions } : {}),
      ...(body.modelDetails !== undefined ? { modelDetails: body.modelDetails } : {}),
      ...(body.manufacturer !== undefined ? { manufacturer: body.manufacturer } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.isFeatured !== undefined ? { isFeatured: Boolean(body.isFeatured) } : {}),
      ...(body.isLimitedDrop !== undefined ? { isLimitedDrop: Boolean(body.isLimitedDrop) } : {}),
      ...(body.preOrderEnabled !== undefined ? { preOrderEnabled: Boolean(body.preOrderEnabled) } : {}),
      ...(body.seoTitle !== undefined ? { seoTitle: body.seoTitle } : {}),
      ...(body.seoDescription !== undefined ? { seoDescription: body.seoDescription } : {}),
      ...(body.sizeChartId !== undefined ? { sizeChartId: body.sizeChartId || null } : {}),
    },
  });

  await logAudit({ actor: admin, action: 'PRODUCT_UPDATED', entityType: 'Product', entityId: updated.id });
  return NextResponse.json({ product: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin('products');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Product id required' }, { status: 400 });

  // Safe delete: preserve historical orders by archiving if ordered
  const orderCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderCount > 0) {
    await prisma.product.update({ where: { id }, data: { status: 'ARCHIVED' } });
    await logAudit({ actor: admin, action: 'PRODUCT_ARCHIVED_SAFE', entityType: 'Product', entityId: id });
    return NextResponse.json({ archived: true, message: 'Product has historical orders so it was archived safely.' });
  }

  await prisma.product.delete({ where: { id } });
  await logAudit({ actor: admin, action: 'PRODUCT_DELETED', entityType: 'Product', entityId: id });
  return NextResponse.json({ deleted: true });
}
