import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionContext, getClientIp, revokeAllUserSessions } from '@/lib/auth';

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const [addresses, preferences, loyalty, consents] = await Promise.all([
    prisma.address.findMany({
      where: { userId: ctx.user.id },
      orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.customerPreference.findUnique({ where: { userId: ctx.user.id } }),
    prisma.loyaltyAccount.findUnique({
      where: { userId: ctx.user.id },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 20 } },
    }),
    prisma.consentRecord.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return NextResponse.json({
    user: ctx.user,
    mfaVerified: ctx.mfaVerified,
    addresses,
    preferences,
    loyalty,
    consents,
  });
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  dob: z.string().trim().optional(),
  gender: z.string().trim().optional(),
  preferredLang: z.string().trim().optional(),
  preferences: z
    .object({
      preferredCollection: z.string().optional(),
      activity: z.string().optional(),
      experience: z.string().optional(),
      topSize: z.string().optional(),
      bottomSize: z.string().optional(),
      sportsBraSize: z.string().optional(),
      fitPreference: z.string().optional(),
      preferredColors: z.string().optional(),
      priceRange: z.string().optional(),
      goals: z.string().optional(),
      heightCm: z.coerce.number().int().min(100).max(240).optional().nullable(),
      weightKg: z.coerce.number().int().min(30).max(220).optional().nullable(),
      chestCm: z.coerce.number().int().min(50).max(180).optional().nullable(),
      waistCm: z.coerce.number().int().min(40).max(180).optional().nullable(),
      hipsCm: z.coerce.number().int().min(50).max(190).optional().nullable(),
    })
    .optional(),
  consents: z
    .object({
      emailMarketing: z.boolean().optional(),
      smsMarketing: z.boolean().optional(),
      whatsappMarketing: z.boolean().optional(),
    })
    .optional(),
  requestDeletion: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const ctx = await getSessionContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile update payload' }, { status: 400 });
  }

  const data = parsed.data;
  const ip = await getClientIp();

  if (data.requestDeletion) {
    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { status: 'DELETION_REQUESTED' },
    });
    await revokeAllUserSessions(ctx.user.id);
    return NextResponse.json({ deletionRequested: true });
  }

  if (data.name || data.dob !== undefined || data.gender !== undefined || data.preferredLang) {
    await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.dob !== undefined ? { dob: data.dob } : {}),
        ...(data.gender !== undefined ? { gender: data.gender } : {}),
        ...(data.preferredLang ? { preferredLang: data.preferredLang } : {}),
      },
    });
  }

  if (data.preferences) {
    await prisma.customerPreference.upsert({
      where: { userId: ctx.user.id },
      update: data.preferences,
      create: { userId: ctx.user.id, ...data.preferences },
    });
  }

  if (data.consents) {
    const map: Array<[string, boolean | undefined]> = [
      ['EMAIL_MARKETING', data.consents.emailMarketing],
      ['SMS_MARKETING', data.consents.smsMarketing],
      ['WHATSAPP_MARKETING', data.consents.whatsappMarketing],
    ];
    for (const [channel, granted] of map) {
      if (typeof granted === 'boolean') {
        await prisma.consentRecord.create({
          data: { userId: ctx.user.id, email: ctx.user.email, channel, granted, version: '1.0', ipAddress: ip },
        });
      }
    }
  }

  return NextResponse.json({ updated: true });
}
