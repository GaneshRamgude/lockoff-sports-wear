import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function GET() {
  const admin = await requireAdmin('theme');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const versions = await prisma.themeVersion.findMany({
    orderBy: { version: 'desc' },
    take: 20,
  });
  return NextResponse.json({ versions });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('theme');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();

  // Rollback to an existing version ID
  if (body.rollbackToId) {
    const target = await prisma.themeVersion.findUnique({ where: { id: body.rollbackToId } });
    if (!target) return NextResponse.json({ error: 'Target theme version not found' }, { status: 404 });

    const latest = await prisma.themeVersion.findFirst({ orderBy: { version: 'desc' } });
    const nextVer = (latest?.version ?? 0) + 1;

    await prisma.$transaction([
      prisma.themeVersion.updateMany({ where: { status: 'PUBLISHED' }, data: { status: 'ARCHIVED' } }),
      prisma.themeVersion.create({
        data: {
          version: nextVer,
          name: `Rollback to v${target.version}`,
          status: 'PUBLISHED',
          configJson: target.configJson,
          createdById: admin.id,
          publishedAt: new Date(),
        },
      }),
    ]);

    revalidatePath('/');
    await logAudit({ actor: admin, action: 'THEME_ROLLED_BACK', entityType: 'ThemeVersion', entityId: target.id });
    return NextResponse.json({ rolledBack: true });
  }

  const publishNow = Boolean(body.publish);
  const latest = await prisma.themeVersion.findFirst({ orderBy: { version: 'desc' } });
  const nextVer = (latest?.version ?? 0) + 1;

  const created = await prisma.$transaction(async (tx) => {
    if (publishNow) {
      await tx.themeVersion.updateMany({ where: { status: 'PUBLISHED' }, data: { status: 'ARCHIVED' } });
    }
    return tx.themeVersion.create({
      data: {
        version: nextVer,
        name: body.name || `Theme v${nextVer}`,
        status: publishNow ? 'PUBLISHED' : 'DRAFT',
        configJson: typeof body.config === 'string' ? body.config : JSON.stringify(body.config),
        createdById: admin.id,
        publishedAt: publishNow ? new Date() : null,
      },
    });
  });

  if (publishNow) revalidatePath('/');
  await logAudit({
    actor: admin,
    action: publishNow ? 'THEME_PUBLISHED' : 'THEME_DRAFT_SAVED',
    entityType: 'ThemeVersion',
    entityId: created.id,
  });

  return NextResponse.json({ themeVersion: created }, { status: 201 });
}
