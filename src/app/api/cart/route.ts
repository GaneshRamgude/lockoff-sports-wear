import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateToken } from '@/lib/crypto';
import { getCurrentUser, GUEST_CART_COOKIE_NAME } from '@/lib/auth';

async function getOrCreateCart(createIfMissing = true) {
  const user = await getCurrentUser();
  if (user) {
    let cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({ data: { userId: user.id } });
    }
    return { cart, newGuestToken: null as string | null };
  }

  const cookieStore = await cookies();
  let guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
  if (guestToken) {
    const cart = await prisma.cart.findUnique({ where: { guestToken } });
    if (cart) return { cart, newGuestToken: null as string | null };
  }

  if (!createIfMissing) return { cart: null, newGuestToken: null as string | null };

  guestToken = generateToken(16);
  const cart = await prisma.cart.create({ data: { guestToken } });
  return { cart, newGuestToken: guestToken };
}

async function buildCartResponse(cartId: string | null) {
  if (!cartId) {
    return { items: [], savedItems: [], couponCode: null, subtotalInr: 0, discountInr: 0, shippingFeeInr: 0, totalInr: 0 };
  }

  const [cart, payShip] = await Promise.all([
    prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { orderBy: { sortOrder: 'asc' }, take: 1 },
                    collection: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    }),
    prisma.paymentShippingSetting.findUnique({ where: { id: 1 } }),
  ]);

  if (!cart) {
    return { items: [], savedItems: [], couponCode: null, subtotalInr: 0, discountInr: 0, shippingFeeInr: 0, totalInr: 0 };
  }

  const activeItems = cart.items.filter((i) => !i.savedForLater);
  const savedItems = cart.items.filter((i) => i.savedForLater);

  const subtotalInr = activeItems.reduce((sum, item) => {
    const unit = item.variant.priceOverrideInr ?? item.variant.product.sellingPriceInr;
    return sum + unit * item.quantity;
  }, 0);

  let discountInr = 0;
  let couponError: string | null = null;
  if (cart.couponCode && subtotalInr > 0) {
    const coupon = await prisma.coupon.findUnique({ where: { code: cart.couponCode } });
    const now = new Date();
    if (
      coupon &&
      coupon.active &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.endsAt || coupon.endsAt >= now) &&
      (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
      subtotalInr >= coupon.minOrderInr
    ) {
      discountInr =
        coupon.type === 'PERCENT'
          ? Math.round((subtotalInr * coupon.value) / 100)
          : coupon.value;
      if (coupon.maxDiscountInr) {
        discountInr = Math.min(discountInr, coupon.maxDiscountInr);
      }
      discountInr = Math.min(discountInr, subtotalInr);
    } else if (cart.couponCode) {
      couponError = 'Coupon requirements not met';
    }
  }

  const afterDiscount = Math.max(0, subtotalInr - discountInr);
  const freeThreshold = payShip?.freeShippingThresholdInr ?? 1999;
  const stdFee = payShip?.standardShippingFeeInr ?? 79;
  const shippingFeeInr = afterDiscount === 0 ? 0 : afterDiscount >= freeThreshold ? 0 : stdFee;

  return {
    id: cart.id,
    items: activeItems,
    savedItems,
    couponCode: cart.couponCode,
    couponError,
    subtotalInr,
    discountInr,
    shippingFeeInr,
    freeShippingThresholdInr: freeThreshold,
    totalInr: afterDiscount + shippingFeeInr,
  };
}

export async function GET() {
  const { cart } = await getOrCreateCart(false);
  const data = await buildCartResponse(cart?.id ?? null);
  return NextResponse.json({ cart: data });
}

const addSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid cart item payload' }, { status: 400 });
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: parsed.data.variantId },
    include: { product: true },
  });

  if (!variant || variant.product.status !== 'PUBLISHED') {
    return NextResponse.json({ error: 'Product variant unavailable' }, { status: 404 });
  }

  const available = Math.max(0, variant.stock - variant.reservedStock);
  if (!variant.product.preOrderEnabled && available < parsed.data.quantity) {
    return NextResponse.json(
      {
        error:
          available === 0
            ? 'This variant is currently out of stock (inventory starts at 0 until confirmed by admin). Use Restock Alert or add test stock in Super Admin.'
            : `Only ${available} units left in stock`,
      },
      { status: 409 }
    );
  }

  const { cart, newGuestToken } = await getOrCreateCart(true);
  if (!cart) return NextResponse.json({ error: 'Could not initialize cart' }, { status: 500 });

  const existing = await prisma.cartItem.findUnique({
    where: {
      cartId_variantId_savedForLater: {
        cartId: cart.id,
        variantId: variant.id,
        savedForLater: false,
      },
    },
  });

  const nextQty = (existing?.quantity ?? 0) + parsed.data.quantity;
  if (!variant.product.preOrderEnabled && available < nextQty) {
    return NextResponse.json({ error: `Only ${available} units available` }, { status: 409 });
  }

  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQty } });
  } else {
    await prisma.cartItem.create({
      data: { cartId: cart.id, variantId: variant.id, quantity: parsed.data.quantity },
    });
  }

  const res = NextResponse.json({ cart: await buildCartResponse(cart.id) });
  if (newGuestToken) {
    res.cookies.set(GUEST_CART_COOKIE_NAME, newGuestToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

const patchSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).optional(),
  savedForLater: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const { cart } = await getOrCreateCart(false);
  if (!cart) return NextResponse.json({ error: 'Cart not found' }, { status: 404 });

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid update' }, { status: 400 });

  const item = await prisma.cartItem.findFirst({
    where: { id: parsed.data.itemId, cartId: cart.id },
    include: { variant: { include: { product: true } } },
  });
  if (!item) return NextResponse.json({ error: 'Cart item not found' }, { status: 404 });

  if (parsed.data.quantity !== undefined) {
    const available = Math.max(0, item.variant.stock - item.variant.reservedStock);
    if (!item.variant.product.preOrderEnabled && available < parsed.data.quantity) {
      return NextResponse.json({ error: `Only ${available} units available` }, { status: 409 });
    }
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: parsed.data.quantity } });
  }

  if (parsed.data.savedForLater !== undefined) {
    const targetConflict = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId_savedForLater: {
          cartId: cart.id,
          variantId: item.variantId,
          savedForLater: parsed.data.savedForLater,
        },
      },
    });
    if (targetConflict) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { savedForLater: parsed.data.savedForLater },
      });
    }
  }

  return NextResponse.json({ cart: await buildCartResponse(cart.id) });
}

export async function DELETE(req: NextRequest) {
  const { cart } = await getOrCreateCart(false);
  if (!cart) return NextResponse.json({ error: 'Cart not found' }, { status: 404 });

  const itemId = req.nextUrl.searchParams.get('itemId');
  if (itemId) {
    await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, savedForLater: false } });
  }

  return NextResponse.json({ cart: await buildCartResponse(cart.id) });
}
