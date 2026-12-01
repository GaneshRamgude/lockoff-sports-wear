import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

const schema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  email: z.string().email().toLowerCase(),
  mobile: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid email is required for restock alert' }, { status: 400 });
  }
  const user = await getCurrentUser();
  await prisma.restockAlert.create({
    data: {
      productId: parsed.data.productId,
      variantId: parsed.data.variantId ?? null,
      email: parsed.data.email,
      mobile: parsed.data.mobile ?? null,
      userId: user?.id ?? null,
    },
  });
  return NextResponse.json({ subscribed: true }, { status: 201 });
}
