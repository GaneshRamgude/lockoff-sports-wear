import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const { heightCm, weightKg, chestCm, waistCm, fitPreference, activity } = await req.json();
  const h = Number(heightCm || 170);
  const w = Number(weightKg || 68);
  const chest = Number(chestCm || 0);
  const waist = Number(waistCm || 0);

  let recommendedSize = 'M';
  if (chest > 0) {
    if (chest < 92) recommendedSize = 'S';
    else if (chest < 98) recommendedSize = 'M';
    else if (chest < 104) recommendedSize = 'L';
    else if (chest < 111) recommendedSize = 'XL';
    else recommendedSize = 'XXL';
  } else {
    const bmiProxy = w / Math.pow(h / 100, 2);
    if (w < 56 && h < 168) recommendedSize = 'XS';
    else if (w < 66) recommendedSize = 'S';
    else if (w < 78 && bmiProxy < 25) recommendedSize = 'M';
    else if (w < 90) recommendedSize = 'L';
    else if (w < 102) recommendedSize = 'XL';
    else recommendedSize = 'XXL';
  }

  if (fitPreference === 'Relaxed' && ['XS', 'S', 'M', 'L', 'XL'].includes(recommendedSize)) {
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    recommendedSize = order[Math.min(order.length - 1, order.indexOf(recommendedSize) + 1)];
  }

  let bottomSize = recommendedSize;
  if (waist > 0) {
    if (waist < 67) bottomSize = 'XS';
    else if (waist < 73) bottomSize = 'S';
    else if (waist < 79) bottomSize = 'M';
    else if (waist < 86) bottomSize = 'L';
    else bottomSize = 'XL';
  }

  const products = await prisma.product.findMany({
    where: {
      status: 'PUBLISHED',
      ...(activity && activity !== 'ALL' ? { activity: String(activity).toUpperCase() } : {}),
    },
    include: { collection: true, images: { take: 1 }, variants: true },
    take: 6,
  });

  return NextResponse.json({
    recommendedTopSize: recommendedSize,
    recommendedBottomSize: bottomSize,
    fitNote:
      fitPreference === 'Compression'
        ? 'Locked-in compression selected — stay true to recommended size.'
        : fitPreference === 'Relaxed'
          ? 'Sized up +1 where appropriate for breathable Mumbai airflow.'
          : 'Balanced athletic fit based on our illustrative garment charts.',
    products,
  });
}
