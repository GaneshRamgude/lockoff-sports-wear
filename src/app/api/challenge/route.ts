import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ logs: [] });
  const logs = await prisma.challengeProgress.findMany({
    where: { userId: user.id, challengeSlug: '30-day-consistency' },
    orderBy: { dayNumber: 'asc' },
  });
  return NextResponse.json({ logs });
}

const logSchema = z.object({
  dayNumber: z.number().int().min(1).max(30),
  note: z.string().trim().max(240).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to track your 30-day challenge' }, { status: 401 });

  const body = await req.json();
  const parsed = logSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid day number' }, { status: 400 });

  const entry = await prisma.challengeProgress.upsert({
    where: {
      userId_challengeSlug_dayNumber: {
        userId: user.id,
        challengeSlug: '30-day-consistency',
        dayNumber: parsed.data.dayNumber,
      },
    },
    update: { note: parsed.data.note ?? null },
    create: {
      userId: user.id,
      challengeSlug: '30-day-consistency',
      dayNumber: parsed.data.dayNumber,
      note: parsed.data.note ?? null,
    },
  });

  return NextResponse.json({ entry }, { status: 201 });
}
