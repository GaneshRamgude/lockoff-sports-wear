import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ tickets: [] });
  const tickets = await prisma.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ tickets });
}

const schema = z.object({
  email: z.string().email().optional(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Subject and message (min 10 chars) are required' }, { status: 400 });
  }
  const email = user?.email || parsed.data.email;
  if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

  const ticketNumber = `LCK-TKT-${Date.now().toString().slice(-6)}`;
  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber,
      userId: user?.id ?? null,
      email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });
  return NextResponse.json({ ticket }, { status: 201 });
}
