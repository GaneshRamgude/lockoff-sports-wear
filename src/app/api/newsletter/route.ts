import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp } from '@/lib/auth';

const schema = z.object({
  email: z.string().trim().email().toLowerCase(),
  consentAccepted: z.literal(true),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid email and marketing consent required' }, { status: 400 });
  }
  const ip = await getClientIp();
  await prisma.$transaction([
    prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      update: { active: true, consentedAt: new Date() },
      create: { email: parsed.data.email, consentVersion: '1.0' },
    }),
    prisma.consentRecord.create({
      data: {
        email: parsed.data.email,
        channel: 'EMAIL_MARKETING',
        granted: true,
        version: '1.0',
        ipAddress: ip,
      },
    }),
  ]);
  return NextResponse.json({ subscribed: true }, { status: 201 });
}
