import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('marketing');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [coupons, bundles, blogPosts, communityItems, reviews, subscribers] = await Promise.all([
    prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.bundle.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.communityItem.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.review.findMany({ include: { product: { select: { name: true } } }, orderBy: { createdAt: 'desc' } }),
    prisma.newsletterSubscriber.findMany({ orderBy: { consentedAt: 'desc' }, take: 100 }),
  ]);

  return NextResponse.json({ coupons, bundles, blogPosts, communityItems, reviews, subscribers });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('marketing');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const { kind, data } = body;

  if (kind === 'COUPON') {
    const coupon = await prisma.coupon.create({
      data: {
        code: String(data.code).trim().toUpperCase(),
        description: data.description || null,
        type: data.type || 'PERCENT',
        value: Number(data.value),
        minOrderInr: Number(data.minOrderInr || 0),
        maxDiscountInr: data.maxDiscountInr ? Number(data.maxDiscountInr) : null,
        maxUses: data.maxUses ? Number(data.maxUses) : null,
        firstOrderOnly: Boolean(data.firstOrderOnly),
        creatorName: data.creatorName || null,
        active: data.active ?? true,
      },
    });
    await logAudit({ actor: admin, action: 'COUPON_CREATED', entityType: 'Coupon', entityId: coupon.id });
    return NextResponse.json({ coupon }, { status: 201 });
  }

  if (kind === 'BLOG') {
    const post = await prisma.blogPost.create({
      data: {
        slug: data.slug,
        title: data.title,
        excerpt: data.excerpt || '',
        contentMarkdown: data.contentMarkdown,
        category: data.category || 'Training',
        coverImageUrl: data.coverImageUrl || null,
        status: data.status || 'PUBLISHED',
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    await logAudit({ actor: admin, action: 'BLOG_CREATED', entityType: 'BlogPost', entityId: post.id });
    return NextResponse.json({ post }, { status: 201 });
  }

  if (kind === 'COMMUNITY') {
    const item = await prisma.communityItem.create({
      data: {
        type: data.type || 'EVENT',
        title: data.title,
        subtitle: data.subtitle || null,
        location: data.location || null,
        mediaUrl: data.mediaUrl || null,
        status: data.status || 'PUBLISHED',
      },
    });
    await logAudit({ actor: admin, action: 'COMMUNITY_ITEM_CREATED', entityType: 'CommunityItem', entityId: item.id });
    return NextResponse.json({ item }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unknown marketing entity kind' }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('marketing');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  if (body.kind === 'COUPON_TOGGLE') {
    const coupon = await prisma.coupon.update({
      where: { id: body.id },
      data: { active: Boolean(body.active) },
    });
    await logAudit({ actor: admin, action: 'COUPON_TOGGLED', entityType: 'Coupon', entityId: coupon.id });
    return NextResponse.json({ coupon });
  }

  if (body.kind === 'REVIEW_STATUS') {
    const review = await prisma.review.update({
      where: { id: body.id },
      data: { status: body.status },
    });
    await logAudit({ actor: admin, action: 'REVIEW_MODERATED', entityType: 'Review', entityId: review.id, details: { status: body.status } });
    return NextResponse.json({ review });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
