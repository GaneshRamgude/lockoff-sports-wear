import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      collection: true,
      category: true,
      sizeChart: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { orderBy: [{ colorName: 'asc' }, { size: 'asc' }] },
      reviews: {
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!product || product.status === 'ARCHIVED') {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  const related = await prisma.product.findMany({
    where: { status: 'PUBLISHED', id: { not: product.id } },
    include: {
      collection: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: true,
    },
    take: 3,
  });

  return NextResponse.json({ product, related });
}
