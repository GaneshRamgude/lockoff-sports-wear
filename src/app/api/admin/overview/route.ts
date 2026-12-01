import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('reports');
  if (!admin) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

  const [
    orders,
    customerCount,
    products,
    variants,
    coupons,
    returnsCount,
    business,
    payShip,
    publishedPoliciesCount,
    ticketsOpen,
  ] = await Promise.all([
    prisma.order.findMany({
      select: { id: true, status: true, paymentStatus: true, totalInr: true, isTestOrder: true, createdAt: true },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.findMany({
      include: { _count: { select: { orderItems: true } } },
    }),
    prisma.productVariant.findMany({ include: { product: { select: { name: true } } } }),
    prisma.coupon.findMany({ select: { code: true, usedCount: true, active: true } }),
    prisma.returnRequest.count(),
    prisma.businessSetting.findUnique({ where: { id: 1 } }),
    prisma.paymentShippingSetting.findUnique({ where: { id: 1 } }),
    prisma.cmsPage.count({ where: { category: 'POLICY', status: 'PUBLISHED' } }),
    prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
  ]);

  const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID' || o.status === 'DELIVERED');
  const totalRevenueInr = paidOrders.reduce((s, o) => s + o.totalInr, 0);
  const lowStockVariants = variants.filter((v) => v.stock <= v.lowStockThreshold);
  const outOfStockVariants = variants.filter((v) => v.stock === 0);
  const verifiedProducts = products.filter((p) => p.specsVerified).length;

  // Phase 5 Launch Gates Checklist (Blueprint Section 13)
  const launchGates = [
    { key: 'logo', label: 'Original presentation logo configured', passed: Boolean(business?.logoUrl) },
    {
      key: 'legal',
      label: 'Legal business name, GSTIN & support phone confirmed',
      passed: Boolean(
        business?.gstin &&
          business?.supportPhone &&
          business?.legalBusinessName &&
          !business.legalBusinessName.includes('Pending')
      ),
    },
    {
      key: 'pickup',
      label: 'Verified pickup address & PIN configured',
      passed: Boolean(business?.pickupAddress && !business.pickupAddress.includes('Confirm') && business?.pickupPin),
    },
    {
      key: 'specs',
      label: 'Verified fabric specs & lab claims for published products',
      passed: products.length > 0 && verifiedProducts === products.length,
    },
    {
      key: 'stock',
      label: 'Initial inventory stocked (> 0 units available)',
      passed: variants.some((v) => v.stock > 0),
    },
    {
      key: 'policies',
      label: 'All 6 legal policies published (Privacy, Terms, Cookies, Shipping, Returns, Refunds)',
      passed: publishedPoliciesCount >= 6,
    },
    {
      key: 'payments',
      label: 'Live payment gateway keys configured (not test mode)',
      passed: Boolean(payShip && !payShip.paymentTestMode && (payShip.razorpayKeyIdMasked || payShip.cashfreeAppIdMasked)),
    },
  ];

  return NextResponse.json({
    metrics: {
      totalOrders: orders.length,
      paidOrdersCount: paidOrders.length,
      totalRevenueInr,
      customerCount,
      productCount: products.length,
      lowStockCount: lowStockVariants.length,
      outOfStockCount: outOfStockVariants.length,
      returnsCount,
      ticketsOpen,
      returnRatePercent: orders.length > 0 ? Number(((returnsCount / orders.length) * 100).toFixed(1)) : 0,
    },
    topProducts: products
      .map((p) => ({ name: p.name, slug: p.slug, orders: p._count.orderItems, price: p.sellingPriceInr }))
      .sort((a, b) => b.orders - a.orders),
    coupons,
    lowStockList: lowStockVariants.slice(0, 12).map((v) => ({
      sku: v.sku,
      productName: v.product.name,
      size: v.size,
      color: v.colorName,
      stock: v.stock,
    })),
    launchGates,
    storeMode: business?.storeMode || 'MAINTENANCE_TEST',
  });
}
