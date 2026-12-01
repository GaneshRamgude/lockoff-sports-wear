import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('pages');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const pages = await prisma.cmsPage.findMany({
    include: { versions: { orderBy: { version: 'desc' }, take: 5 } },
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
  });
  return NextResponse.json({ pages });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('pages');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Page id required' }, { status: 400 });

  const existing = await prisma.cmsPage.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: 'Page not found' }, { status: 404 });

  const nextVersion = existing.version + 1;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.cmsPageVersion.create({
      data: {
        pageId: existing.id,
        version: existing.version,
        contentMarkdown: existing.contentMarkdown,
        editedById: admin.id,
      },
    });
    return tx.cmsPage.update({
      where: { id: existing.id },
      data: {
        title: body.title ?? existing.title,
        status: body.status ?? existing.status,
        contentMarkdown: body.contentMarkdown ?? existing.contentMarkdown,
        effectiveDate: body.effectiveDate !== undefined ? body.effectiveDate : existing.effectiveDate,
        grievanceContact: body.grievanceContact !== undefined ? body.grievanceContact : existing.grievanceContact,
        eligibilityRulesJson: body.eligibilityRulesJson !== undefined ? body.eligibilityRulesJson : existing.eligibilityRulesJson,
        version: nextVersion,
      },
    });
  });

  await logAudit({
    actor: admin,
    action: updated.status === 'PUBLISHED' ? 'CMS_PAGE_PUBLISHED' : 'CMS_PAGE_UPDATED',
    entityType: 'CmsPage',
    entityId: updated.id,
    details: { slug: updated.slug, version: nextVersion },
  });

  return NextResponse.json({ page: updated });
}
