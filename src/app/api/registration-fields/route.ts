import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const fields = await prisma.registrationField.findMany({
    where: { requirement: { not: 'HIDDEN' } },
    orderBy: { sortOrder: 'asc' },
  });
  return NextResponse.json({ fields });
}
