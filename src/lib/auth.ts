import { cookies, headers } from 'next/headers';
import { prisma } from './prisma';
import { generateToken, hashToken } from './crypto';
import { hasPermission, isAdminRole, Permission } from './rbac';

export const SESSION_COOKIE_NAME = 'lockoff_session';
export const GUEST_CART_COOKIE_NAME = 'lockoff_guest_cart';
const SESSION_TTL_DAYS = 14;

// Sliding window in-memory rate limiter (per IP/key)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(key) ?? [];
  const valid = prev.filter((ts) => now - ts < windowMs);
  if (valid.length >= maxRequests) {
    rateBuckets.set(key, valid);
    return false;
  }
  valid.push(now);
  rateBuckets.set(key, valid);
  return true;
}

export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '127.0.0.1';
  } catch {
    return '127.0.0.1';
  }
}

export async function createSession(userId: string, mfaVerified = false) {
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  let userAgent = 'unknown';
  let ipAddress = '127.0.0.1';
  try {
    const h = await headers();
    userAgent = h.get('user-agent') || 'unknown';
    ipAddress = h.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  } catch {
    // ignore outside request context
  }

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      userAgent: userAgent.slice(0, 240),
      ipAddress,
      mfaVerified,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function getSessionContext() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          customerCode: true,
          name: true,
          email: true,
          emailVerified: true,
          mobile: true,
          mobileVerified: true,
          role: true,
          status: true,
          profilePhotoUrl: true,
          dob: true,
          gender: true,
          preferredLang: true,
          mfaEnabled: true,
          lastLoginAt: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || session.user.status === 'SUSPENDED') {
    return null;
  }

  return {
    sessionId: session.id,
    mfaVerified: session.mfaVerified,
    user: session.user,
  };
}

export async function getCurrentUser() {
  const ctx = await getSessionContext();
  return ctx?.user ?? null;
}

export async function requireCustomer() {
  const ctx = await getSessionContext();
  if (!ctx) return null;
  return ctx.user;
}

export async function requireAdmin(permission?: Permission) {
  const ctx = await getSessionContext();
  if (!ctx) return null;
  if (!isAdminRole(ctx.user.role)) return null;
  if (!ctx.mfaVerified) return null; // Mandatory Admin MFA per blueprint Section 04 & 10
  if (permission && !hasPermission(ctx.user.role, permission)) return null;
  return ctx.user;
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await prisma.session.deleteMany({
      where: { tokenHash: hashToken(rawToken) },
    });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function logAudit(params: {
  actor?: { id: string; email: string; role: string } | null;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actor?.id ?? null,
      actorEmail: params.actor?.email ?? null,
      actorRole: params.actor?.role ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      detailsJson: params.details ? JSON.stringify(params.details) : null,
    },
  });
}

export async function mergeGuestCartIntoUser(userId: string) {
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  if (!guestToken) return;

  const guestCart = await prisma.cart.findUnique({
    where: { guestToken },
    include: { items: true },
  });

  if (!guestCart || guestCart.items.length === 0) return;

  let userCart = await prisma.cart.findFirst({
    where: { userId },
  });

  if (!userCart) {
    userCart = await prisma.cart.create({ data: { userId } });
  }

  for (const item of guestCart.items) {
    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId_savedForLater: {
          cartId: userCart.id,
          variantId: item.variantId,
          savedForLater: item.savedForLater,
        },
      },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          variantId: item.variantId,
          quantity: item.quantity,
          savedForLater: item.savedForLater,
        },
      });
    }
  }

  await prisma.cart.delete({ where: { id: guestCart.id } });
  cookieStore.delete(GUEST_CART_COOKIE_NAME);
}
