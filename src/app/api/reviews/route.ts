import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(1000),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in to submit a review' }, { status: 401 });

  const json = await req.json();
  const parsed = reviewSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid review' }, { status: 400 });
  }

  // Genuine review check: see if user has a delivered order containing this product
  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId: parsed.data.productId,
      order: { userId: user.id, status: { in: ['DELIVERED', 'PAYMENT_VERIFIED', 'PLACED'] } },
    },
  });

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: user.id,
      authorName: user.name,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      verifiedPurchase: Boolean(purchased),
      status: purchased ? 'APPROVED' : 'PENDING',
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
