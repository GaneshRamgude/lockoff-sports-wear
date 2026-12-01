import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { lookupIndianPin } from '@/lib/indian-pin';

const addressSchema = z.object({
  recipientName: z.string().trim().min(2),
  deliveryContact: z.string().trim().min(10),
  alternateContact: z.string().trim().optional(),
  flatHouse: z.string().trim().min(1),
  buildingSociety: z.string().trim().optional(),
  floor: z.string().trim().optional(),
  streetRoad: z.string().trim().min(2),
  locality: z.string().trim().min(2),
  landmark: z.string().trim().optional(),
  villageTown: z.string().trim().optional(),
  city: z.string().trim().min(2),
  district: z.string().trim().optional(),
  stateUt: z.string().trim().min(2),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian PIN required'),
  country: z.string().trim().default('India'),
  addressType: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
  deliveryInstructions: z.string().trim().optional(),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid address' }, { status: 400 });
  }

  if (!lookupIndianPin(parsed.data.pinCode).valid) {
    return NextResponse.json({ error: 'Invalid 6-digit Indian PIN' }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefaultShipping) {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefaultShipping: false } });
    }
    if (parsed.data.isDefaultBilling) {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefaultBilling: false } });
    }
    return tx.address.create({ data: { userId: user.id, ...parsed.data } });
  });

  return NextResponse.json({ address: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Address ID required' }, { status: 400 });

  await prisma.address.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ deleted: true });
}
