import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim();
  const gender = sp.get('gender')?.toUpperCase();
  const collection = sp.get('collection')?.toLowerCase();
  const activity = sp.get('activity')?.toUpperCase();
  const size = sp.get('size')?.toUpperCase();
  const color = sp.get('color')?.toLowerCase();
  const inStockOnly = sp.get('inStock') === 'true';
  const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined;
  const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined;
  const sort = sp.get('sort') || 'newest';

  const where: Record<string, unknown> = { status: 'PUBLISHED' };
  if (gender && gender !== 'ALL') {
    if (gender === 'MEN' || gender === 'WOMEN') {
      where.gender = { in: [gender, 'UNISEX'] };
    } else {
      where.gender = gender;
    }
  }
  if (collection && collection !== 'all') {
    where.collection = { slug: collection };
  }
  if (activity && activity !== 'ALL') {
    where.activity = activity;
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.sellingPriceInr = {
      ...(minPrice !== undefined ? { gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
    };
  }
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { shortDescription: { contains: q } },
      { activity: { contains: q } },
    ];
  }

  let products = await prisma.product.findMany({
    where,
    include: {
      collection: true,
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: true,
      reviews: { where: { status: 'APPROVED' }, select: { rating: true } },
      _count: { select: { orderItems: true } },
    },
    orderBy:
      sort === 'price-asc'
        ? { sellingPriceInr: 'asc' }
        : sort === 'price-desc'
          ? { sellingPriceInr: 'desc' }
          : { createdAt: 'desc' },
  });

  if (size) {
    products = products.filter((p) => p.variants.some((v) => v.size.toUpperCase() === size));
  }
  if (color) {
    products = products.filter((p) =>
      p.variants.some((v) => v.colorName.toLowerCase().includes(color))
    );
  }
  if (inStockOnly) {
    products = products.filter(
      (p) => p.preOrderEnabled || p.variants.some((v) => v.stock - v.reservedStock > 0)
    );
  }

  const enriched = products.map((p) => {
    const totalStock = p.variants.reduce((acc, v) => acc + Math.max(0, v.stock - v.reservedStock), 0);
    const avgRating =
      p.reviews.length > 0
        ? Number((p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length).toFixed(1))
        : null;
    return {
      ...p,
      totalStock,
      avgRating,
      reviewCount: p.reviews.length,
      salesCount: p._count.orderItems,
    };
  });

  if (sort === 'popularity') {
    enriched.sort((a, b) => b.salesCount - a.salesCount);
  } else if (sort === 'rating') {
    enriched.sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0));
  }

  return NextResponse.json({ products: enriched });
}
