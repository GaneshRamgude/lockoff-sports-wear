import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, GUEST_CART_COOKIE_NAME } from '@/lib/auth';
import { lookupIndianPin } from '@/lib/indian-pin';

const addressInput = z.object({
  recipientName: z.string().trim().min(2),
  deliveryContact: z.string().trim().min(10),
  flatHouse: z.string().trim().min(1),
  buildingSociety: z.string().trim().optional(),
  streetRoad: z.string().trim().min(2),
  locality: z.string().trim().min(2),
  landmark: z.string().trim().optional(),
  city: z.string().trim().min(2),
  stateUt: z.string().trim().min(2),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian PIN required'),
  addressType: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
  deliveryInstructions: z.string().trim().optional(),
});

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  paymentMethod: z.enum(['RAZORPAY', 'CASHFREE', 'COD']),
  guestEmail: z.string().trim().email().toLowerCase().optional(),
  guestMobile: z.string().trim().min(10).optional(),
  shippingAddress: addressInput,
  sameAsShipping: z.boolean().default(true),
  billingAddress: addressInput.optional(),
  companyName: z.string().trim().optional(),
  gstin: z.string().trim().optional(),
  couponCode: z.string().trim().optional(),
  notes: z.string().trim().max(400).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      items: true,
      payments: true,
      shipment: true,
      invoice: true,
      returnRequests: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const [business, payShip, guestFlag, codFlag] = await Promise.all([
      prisma.businessSetting.findUnique({ where: { id: 1 } }),
      prisma.paymentShippingSetting.findUnique({ where: { id: 1 } }),
      prisma.featureFlag.findUnique({ where: { key: 'guest_checkout' } }),
      prisma.featureFlag.findUnique({ where: { key: 'cod' } }),
    ]);

    if (business?.storeMode === 'COMING_SOON') {
      return NextResponse.json({ error: 'Store is currently in Coming Soon mode.' }, { status: 403 });
    }

    if (!user && guestFlag && !guestFlag.enabled) {
      return NextResponse.json({ error: 'Please sign in to place an order.' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout details' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Idempotency guard: return existing order if already processed
    const existingByKey = await prisma.order.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      include: { items: true, payments: true, invoice: true, shipment: true },
    });
    if (existingByKey) {
      return NextResponse.json({ order: existingByKey, deduplicated: true });
    }

    if (!user && (!data.guestEmail || !data.guestMobile)) {
      return NextResponse.json({ error: 'Email and mobile are required for guest checkout' }, { status: 400 });
    }

    // Validate PIN serviceability
    const pinCheck = lookupIndianPin(data.shippingAddress.pinCode);
    if (!pinCheck.valid) {
      return NextResponse.json({ error: 'Invalid shipping PIN code' }, { status: 400 });
    }
    let restrictedPins: string[] = [];
    try {
      restrictedPins = JSON.parse(payShip?.restrictedPinsJson || '[]');
    } catch {
      restrictedPins = [];
    }
    if (restrictedPins.includes(pinCheck.pinCode)) {
      return NextResponse.json({ error: `Delivery to PIN ${pinCheck.pinCode} is currently restricted` }, { status: 400 });
    }

    // Locate user's or guest's cart
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
    const cart = user
      ? await prisma.cart.findFirst({ where: { userId: user.id } })
      : guestToken
        ? await prisma.cart.findUnique({ where: { guestToken } })
        : null;

    if (!cart) {
      return NextResponse.json({ error: 'Your shopping bag is empty' }, { status: 400 });
    }

    const cartItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id, savedForLater: false },
      include: {
        variant: {
          include: {
            product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
          },
        },
      },
    });

    if (cartItems.length === 0) {
      return NextResponse.json({ error: 'Your shopping bag is empty' }, { status: 400 });
    }

    if (data.paymentMethod === 'COD') {
      if ((codFlag && !codFlag.enabled) || !(payShip?.codEnabled ?? true)) {
        return NextResponse.json({ error: 'Cash on Delivery is currently disabled' }, { status: 400 });
      }
    }

    // Atomic transaction: verify stock, decrement stock, calculate server totals, create order/payment/invoice/shipment
    const result = await prisma.$transaction(async (tx) => {
      let subtotalInr = 0;
      let gstInr = 0;

      const orderItemsData: Array<{
        productId: string;
        variantId: string;
        productName: string;
        sku: string;
        size: string;
        colorName: string;
        unitPriceInr: number;
        gstRatePercent: number;
        quantity: number;
        totalInr: number;
        imageUrl: string | null;
      }> = [];

      for (const ci of cartItems) {
        const freshVariant = await tx.productVariant.findUnique({
          where: { id: ci.variantId },
          include: { product: { include: { images: { take: 1 } } } },
        });
        if (!freshVariant || freshVariant.product.status !== 'PUBLISHED') {
          throw new Error(`UNAVAILABLE:${ci.variant.product.name}`);
        }
        const available = Math.max(0, freshVariant.stock - freshVariant.reservedStock);
        if (!freshVariant.product.preOrderEnabled && available < ci.quantity) {
          throw new Error(`STOCK:${freshVariant.product.name} (${freshVariant.size}) only has ${available} left`);
        }

        // Atomic stock decrement (never goes negative unless pre-order)
        if (!freshVariant.product.preOrderEnabled) {
          const updated = await tx.productVariant.updateMany({
            where: {
              id: freshVariant.id,
              stock: { gte: ci.quantity },
            },
            data: { stock: { decrement: ci.quantity } },
          });
          if (updated.count === 0) {
            throw new Error(`STOCK:${freshVariant.product.name} (${freshVariant.size}) just went out of stock`);
          }
          await tx.inventoryMovement.create({
            data: {
              variantId: freshVariant.id,
              delta: -ci.quantity,
              reason: 'ORDER',
              referenceId: data.idempotencyKey,
              note: 'Checkout stock allocation',
            },
          });
        }

        const unitPrice = freshVariant.priceOverrideInr ?? freshVariant.product.sellingPriceInr;
        const lineTotal = unitPrice * ci.quantity;
        const gstRate = freshVariant.product.gstRatePercent ?? payShip?.defaultGstRate ?? 5;
        // Prices are GST-inclusive per presentation p.9: extract included tax component
        const lineGst = Math.round(lineTotal - lineTotal / (1 + gstRate / 100));

        subtotalInr += lineTotal;
        gstInr += lineGst;

        orderItemsData.push({
          productId: freshVariant.product.id,
          variantId: freshVariant.id,
          productName: freshVariant.product.name,
          sku: freshVariant.sku,
          size: freshVariant.size,
          colorName: freshVariant.colorName,
          unitPriceInr: unitPrice,
          gstRatePercent: gstRate,
          quantity: ci.quantity,
          totalInr: lineTotal,
          imageUrl: freshVariant.product.images[0]?.url ?? null,
        });
      }

      // Server-side coupon calculation
      const activeCouponCode = (data.couponCode || cart.couponCode || '').trim().toUpperCase();
      let discountInr = 0;
      let appliedCouponId: string | null = null;
      if (activeCouponCode) {
        const coupon = await tx.coupon.findUnique({ where: { code: activeCouponCode } });
        const now = new Date();
        if (
          coupon &&
          coupon.active &&
          (!coupon.startsAt || coupon.startsAt <= now) &&
          (!coupon.endsAt || coupon.endsAt >= now) &&
          (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
          subtotalInr >= coupon.minOrderInr
        ) {
          let firstOrderOk = true;
          if (coupon.firstOrderOnly && user) {
            const prior = await tx.order.findFirst({
              where: { userId: user.id, status: { not: 'CANCELLED' } },
            });
            if (prior) firstOrderOk = false;
          }
          if (firstOrderOk) {
            discountInr =
              coupon.type === 'PERCENT'
                ? Math.round((subtotalInr * coupon.value) / 100)
                : coupon.value;
            if (coupon.maxDiscountInr) discountInr = Math.min(discountInr, coupon.maxDiscountInr);
            discountInr = Math.min(discountInr, subtotalInr);
            appliedCouponId = coupon.id;
          }
        }
      }

      const afterDiscount = Math.max(0, subtotalInr - discountInr);
      const freeThreshold = payShip?.freeShippingThresholdInr ?? 1999;
      const shippingFeeInr = afterDiscount >= freeThreshold ? 0 : (payShip?.standardShippingFeeInr ?? 79);

      let codFeeInr = 0;
      if (data.paymentMethod === 'COD') {
        const minCod = payShip?.codMinOrderInr ?? 499;
        const maxCod = payShip?.codMaxOrderInr ?? 10000;
        if (afterDiscount < minCod || afterDiscount > maxCod) {
          throw new Error(`COD_RANGE:COD is available for orders between ₹${minCod} and ₹${maxCod}`);
        }
        codFeeInr = payShip?.codFeeInr ?? 49;
      }

      const totalInr = afterDiscount + shippingFeeInr + codFeeInr;
      const orderNumber = `LCK-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const invoiceNumber = `${payShip?.invoicePrefix || 'LOCK-INV-'}${Date.now().toString().slice(-6)}`;
      const billingSnapshot = data.sameAsShipping || !data.billingAddress ? data.shippingAddress : data.billingAddress;
      const isTestOrder = (business?.storeMode !== 'LIVE') || (payShip?.paymentTestMode ?? true);

      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: data.idempotencyKey,
          userId: user?.id ?? null,
          guestEmail: user ? null : data.guestEmail ?? null,
          guestMobile: user ? null : data.guestMobile ?? null,
          status: data.paymentMethod === 'COD' ? 'COD_APPROVED' : 'PLACED',
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING',
          subtotalInr,
          discountInr,
          gstInr,
          shippingFeeInr,
          codFeeInr,
          totalInr,
          couponCode: appliedCouponId ? activeCouponCode : null,
          companyName: data.companyName ?? null,
          gstin: data.gstin ?? null,
          shippingAddressSnapshotJson: JSON.stringify(data.shippingAddress),
          billingAddressSnapshotJson: JSON.stringify(billingSnapshot),
          isTestOrder,
          notes: data.notes ?? null,
          items: { create: orderItemsData },
          payments: {
            create: {
              provider: data.paymentMethod,
              gatewayOrderId: `gw_${orderNumber}`,
              amountInr: totalInr,
              status: 'PENDING',
              isTestMode: isTestOrder,
            },
          },
          shipment: {
            create: {
              provider: payShip?.courierProvider || 'SHIPROCKET',
              status: 'PENDING',
              estimatedDelivery: pinCheck.estimatedDays,
            },
          },
          invoice: {
            create: {
              invoiceNumber,
              gstin: data.gstin ?? business?.gstin ?? null,
              companyName: data.companyName ?? null,
              subtotalInr: afterDiscount,
              gstInr,
              totalInr,
            },
          },
        },
        include: { items: true, payments: true, shipment: true, invoice: true },
      });

      if (appliedCouponId) {
        await tx.coupon.update({ where: { id: appliedCouponId }, data: { usedCount: { increment: 1 } } });
        await tx.couponRedemption.create({
          data: { couponId: appliedCouponId, orderId: order.id, userId: user?.id ?? null, discountInr },
        });
      }

      // Clear active cart items
      await tx.cartItem.deleteMany({ where: { cartId: cart.id, savedForLater: false } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return order;
    });

    return NextResponse.json({ order: result }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Checkout failed';
    if (msg.startsWith('STOCK:') || msg.startsWith('UNAVAILABLE:') || msg.startsWith('COD_RANGE:')) {
      return NextResponse.json({ error: msg.split(':').slice(1).join(':') }, { status: 409 });
    }
    console.error('Order creation error:', err);
    return NextResponse.json({ error: 'Unable to process order' }, { status: 500 });
  }
}
