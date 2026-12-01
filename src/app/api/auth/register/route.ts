import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, generateNumericOtp, hashToken } from '@/lib/crypto';
import { checkRateLimit, createSession, getClientIp, mergeGuestCartIntoUser } from '@/lib/auth';
import { lookupIndianPin } from '@/lib/indian-pin';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number (with or without +91)'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  confirmPassword: z.string(),
  termsAccepted: z.literal(true, { errorMap: () => ({ message: 'You must accept Terms & Conditions' }) }),
  privacyAccepted: z.literal(true, { errorMap: () => ({ message: 'You must acknowledge the Privacy Policy' }) }),
  alternateContact: z.string().trim().optional(),
  dob: z.string().trim().optional(),
  gender: z.string().trim().optional(),
  preferredLang: z.string().trim().optional(),
  // Optional Step 2 Address
  skipAddress: z.boolean().optional(),
  address: z
    .object({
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
      addressType: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
      deliveryInstructions: z.string().trim().optional(),
    })
    .optional(),
  // Optional Step 3 Preferences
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
      heightCm: z.coerce.number().int().min(100).max(240).optional().or(z.literal('')),
      weightKg: z.coerce.number().int().min(30).max(220).optional().or(z.literal('')),
      referralCode: z.string().trim().optional(),
      discoverySource: z.string().trim().optional(),
    })
    .optional(),
  consents: z
    .object({
      emailMarketing: z.boolean().default(false),
      smsMarketing: z.boolean().default(false),
      whatsappMarketing: z.boolean().default(false),
    })
    .optional(),
  customFields: z.record(z.string()).optional(),
});

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return raw;
}

export async function POST(req: NextRequest) {
  try {
    const ip = await getClientIp();
    if (!checkRateLimit(`register:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: 'Too many registration attempts. Please wait a minute.' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.password !== data.confirmPassword) {
      return NextResponse.json({ error: 'Password and confirmation do not match' }, { status: 400 });
    }

    const mobileNormalized = normalizeMobile(data.mobile);

    // Check dynamic custom required registration fields configured by Super Admin
    const dynamicFields = await prisma.registrationField.findMany({
      where: { requirement: 'REQUIRED', isCore: false },
    });
    for (const df of dynamicFields) {
      const val = data.customFields?.[df.key];
      if (!val || !val.trim()) {
        return NextResponse.json({ error: `${df.label} is required` }, { status: 400 });
      }
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { mobile: mobileNormalized }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email or mobile number already exists' },
        { status: 409 }
      );
    }

    if (data.address && !lookupIndianPin(data.address.pinCode).valid) {
      return NextResponse.json({ error: 'Invalid 6-digit Indian PIN code' }, { status: 400 });
    }

    const customerCode = `LOCK-CUST-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
    const myReferralCode = `LOCK${data.fullName.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5)}${Math.floor(10 + Math.random() * 89)}`;

    // Never store plaintext password or confirmPassword
    const passwordHash = hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          customerCode,
          name: data.fullName,
          email: data.email,
          mobile: mobileNormalized,
          passwordHash,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          dob: data.dob || null,
          gender: data.gender || null,
          preferredLang: data.preferredLang || 'en',
        },
      });

      await tx.authIdentity.create({
        data: {
          userId: createdUser.id,
          provider: 'EMAIL_PASSWORD',
          providerAccountId: data.email,
        },
      });

      if (data.address && !data.skipAddress) {
        await tx.address.create({
          data: {
            userId: createdUser.id,
            ...data.address,
            isDefaultShipping: true,
            isDefaultBilling: true,
          },
        });
      }

      await tx.customerPreference.create({
        data: {
          userId: createdUser.id,
          preferredCollection: data.preferences?.preferredCollection || null,
          activity: data.preferences?.activity || null,
          experience: data.preferences?.experience || null,
          topSize: data.preferences?.topSize || null,
          bottomSize: data.preferences?.bottomSize || null,
          sportsBraSize: data.preferences?.sportsBraSize || null,
          fitPreference: data.preferences?.fitPreference || null,
          preferredColors: data.preferences?.preferredColors || null,
          priceRange: data.preferences?.priceRange || null,
          goals: data.preferences?.goals || null,
          heightCm: typeof data.preferences?.heightCm === 'number' ? data.preferences.heightCm : null,
          weightKg: typeof data.preferences?.weightKg === 'number' ? data.preferences.weightKg : null,
          referralCode: myReferralCode,
          discoverySource: data.preferences?.discoverySource || null,
        },
      });

      if (data.customFields) {
        for (const [key, value] of Object.entries(data.customFields)) {
          if (value !== undefined && value !== '') {
            await tx.registrationFieldValue.create({
              data: { userId: createdUser.id, fieldKey: key, value: String(value) },
            });
          }
        }
      }

      // Consent audit records with version & timestamp
      await tx.consentRecord.createMany({
        data: [
          { userId: createdUser.id, email: data.email, channel: 'TERMS', granted: true, version: '1.0', ipAddress: ip },
          { userId: createdUser.id, email: data.email, channel: 'PRIVACY', granted: true, version: '1.0', ipAddress: ip },
          { userId: createdUser.id, email: data.email, channel: 'EMAIL_MARKETING', granted: Boolean(data.consents?.emailMarketing), version: '1.0', ipAddress: ip },
          { userId: createdUser.id, email: data.email, channel: 'SMS_MARKETING', granted: Boolean(data.consents?.smsMarketing), version: '1.0', ipAddress: ip },
          { userId: createdUser.id, email: data.email, channel: 'WHATSAPP_MARKETING', granted: Boolean(data.consents?.whatsappMarketing), version: '1.0', ipAddress: ip },
        ],
      });

      if (data.consents?.emailMarketing) {
        await tx.newsletterSubscriber.upsert({
          where: { email: data.email },
          update: { active: true },
          create: { email: data.email, consentVersion: '1.0' },
        });
      }

      // Loyalty account
      await tx.loyaltyAccount.create({
        data: {
          userId: createdUser.id,
          pointsBalance: 100,
          lifetimeEarned: 100,
          tier: 'STARTER',
          transactions: { create: { delta: 100, reason: 'Registration Welcome Bonus' } },
        },
      });

      // Handle referral code if supplied
      if (data.preferences?.referralCode) {
        const refPref = await tx.customerPreference.findUnique({
          where: { referralCode: data.preferences.referralCode.trim().toUpperCase() },
        });
        if (refPref) {
          await tx.referral.create({
            data: {
              referrerId: refPref.userId,
              referredUserId: createdUser.id,
              code: data.preferences.referralCode.trim().toUpperCase(),
              status: 'COMPLETED',
              rewardPoints: 100,
            },
          });
        }
      }

      return createdUser;
    });

    // Generate mobile verification OTP in test mode
    const verifyOtp = generateNumericOtp(6);
    await prisma.otpCode.create({
      data: {
        target: mobileNormalized,
        channel: 'MOBILE',
        codeHash: hashToken(verifyOtp),
        purpose: 'VERIFY_MOBILE',
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });

    await createSession(user.id, false);
    await mergeGuestCartIntoUser(user.id);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          customerCode: user.customerCode,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
        },
        testVerificationOtp: process.env.OTP_PROVIDER === 'mock' ? verifyOtp : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Registration failed. Please try again.' }, { status: 500 });
  }
}
