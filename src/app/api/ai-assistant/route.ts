import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const flag = await prisma.featureFlag.findUnique({ where: { key: 'ai_assistant' } });
  if (flag && !flag.enabled) {
    return NextResponse.json({ error: 'AI shopping assistant is disabled' }, { status: 403 });
  }

  const { message } = await req.json();
  const q = String(message || '').trim().toLowerCase();

  const products = await prisma.product.findMany({
    where: { status: 'PUBLISHED' },
    include: { collection: true, variants: true },
  });

  // Grounded retrieval directly from DB catalogue
  let matches = products;
  if (q.includes('entry') || q.includes('budget') || q.includes('cheap') || q.includes('beginner') || q.includes('999')) {
    matches = products.filter((p) => p.collection.slug === 'entry-ramp');
  } else if (q.includes('upgrade') || q.includes('premium') || q.includes('compression') || q.includes('jacket')) {
    matches = products.filter((p) => p.collection.slug === 'upgrade');
  } else if (q.includes('women') || q.includes('bra') || q.includes('legging')) {
    matches = products.filter((p) => p.gender === 'WOMEN' || p.gender === 'UNISEX');
  } else if (q.includes('men') || q.includes('tee') || q.includes('shirt')) {
    matches = products.filter((p) => p.gender === 'MEN' || p.gender === 'UNISEX');
  }

  if (q.includes('size') || q.includes('fit')) {
    return NextResponse.json({
      reply:
        'For accurate sizing, use our Fit Finder (/fit-finder) or open any product page Size Guide. Note: Upgrade Compression Top fits like a second skin—size up if you prefer relaxed drape.',
      products: matches.slice(0, 3).map((p) => ({
        name: p.name,
        slug: p.slug,
        price: p.sellingPriceInr,
        collection: p.collection.name,
        totalStock: p.variants.reduce((a, v) => a + Math.max(0, v.stock - v.reservedStock), 0),
      })),
    });
  }

  if (q.includes('ship') || q.includes('delivery') || q.includes('mumbai') || q.includes('cod')) {
    const ship = await prisma.paymentShippingSetting.findUnique({ where: { id: 1 } });
    return NextResponse.json({
      reply: `We ship from Andheri West, Mumbai. Current test configuration: ₹${ship?.standardShippingFeeInr ?? 79} standard shipping (free above ₹${ship?.freeShippingThresholdInr ?? 1999}), estimated ${ship?.estimatedDeliveryDays ?? '3-7 business days'}, and COD fee ₹${ship?.codFeeInr ?? 49}.`,
      products: [],
    });
  }

  return NextResponse.json({
    reply: `Here are the matching LOCKOFF pieces from our live database (${matches.length} found). Prices are illustrative INR incl. GST:`,
    products: matches.slice(0, 4).map((p) => ({
      name: p.name,
      slug: p.slug,
      price: p.sellingPriceInr,
      collection: p.collection.name,
      totalStock: p.variants.reduce((a, v) => a + Math.max(0, v.stock - v.reservedStock), 0),
    })),
  });
}
