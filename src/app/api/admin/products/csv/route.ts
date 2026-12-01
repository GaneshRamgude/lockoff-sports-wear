import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('products:read');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const products = await prisma.product.findMany({
    include: { category: true, collection: true, variants: true },
  });

  const headers = ['skuPrefix', 'name', 'slug', 'collectionSlug', 'categorySlug', 'gender', 'activity', 'mrpInr', 'sellingPriceInr', 'gstRatePercent', 'status'];
  const rows = products.map((p) =>
    [p.skuPrefix, `"${p.name.replace(/"/g, '""')}"`, p.slug, p.collection.slug, p.category.slug, p.gender, p.activity, p.mrpInr, p.sellingPriceInr, p.gstRatePercent, p.status].join(',')
  );

  return new NextResponse([headers.join(','), ...rows].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="lockoff-catalogue.csv"',
    },
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('products');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { csvText } = await req.json();
  if (!csvText || typeof csvText !== 'string') {
    return NextResponse.json({ error: 'csvText required' }, { status: 400 });
  }

  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return NextResponse.json({ error: 'CSV must have header and at least one row' }, { status: 400 });

  const [collections, categories] = await Promise.all([
    prisma.collection.findMany(),
    prisma.category.findMany(),
  ]);
  const colMap = new Map(collections.map((c) => [c.slug, c.id]));
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  let imported = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    const [skuPrefix, name, slug, collectionSlug, categorySlug, gender, activity, mrpInr, sellingPriceInr, gstRatePercent, status] = cols;
    if (!skuPrefix || !name || !slug) continue;
    const collectionId = colMap.get(collectionSlug) || collections[0]?.id;
    const categoryId = catMap.get(categorySlug) || categories[0]?.id;
    if (!collectionId || !categoryId) continue;

    await prisma.product.upsert({
      where: { slug },
      update: {
        name,
        mrpInr: Number(mrpInr) || 999,
        sellingPriceInr: Number(sellingPriceInr) || 999,
        gstRatePercent: Number(gstRatePercent) || 5,
        status: status || 'DRAFT',
      },
      create: {
        skuPrefix,
        name,
        slug,
        collectionId,
        categoryId,
        gender: gender || 'UNISEX',
        activity: activity || 'GYM',
        mrpInr: Number(mrpInr) || 999,
        sellingPriceInr: Number(sellingPriceInr) || 999,
        gstRatePercent: Number(gstRatePercent) || 5,
        shortDescription: `${name} — imported via CSV`,
        description: `${name} — imported via CSV`,
        status: status || 'DRAFT',
      },
    });
    imported++;
  }

  await logAudit({ actor: admin, action: 'PRODUCTS_CSV_IMPORTED', entityType: 'Product', details: { imported } });
  return NextResponse.json({ imported });
}
