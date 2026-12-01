import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import { ADMIN_ROLES } from '@/lib/rbac';

export async function GET() {
  const admin = await requireAdmin('feature_flags');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [flags, staff, auditLogs] = await Promise.all([
    prisma.featureFlag.findMany({ orderBy: { key: 'asc' } }),
    prisma.user.findMany({
      where: { role: { in: [...ADMIN_ROLES] } },
      select: { id: true, name: true, email: true, role: true, status: true, mfaEnabled: true, lastLoginAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 80 }),
  ]);

  return NextResponse.json({ flags, staff, auditLogs });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();

  if (body.kind === 'TOGGLE_FLAG') {
    const admin = await requireAdmin('feature_flags');
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const flag = await prisma.featureFlag.findUnique({ where: { key: body.key } });
    if (!flag) return NextResponse.json({ error: 'Flag not found' }, { status: 404 });

    // Validate dependency before activation (Section 10)
    if (body.enabled && flag.dependsOnKey) {
      const dep = await prisma.featureFlag.findUnique({ where: { key: flag.dependsOnKey } });
      if (dep && !dep.enabled) {
        return NextResponse.json(
          { error: `Cannot enable "${flag.label}" until "${dep.label}" (${dep.key}) is enabled.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.featureFlag.update({
      where: { key: body.key },
      data: { enabled: Boolean(body.enabled), updatedById: admin.id },
    });
    await logAudit({
      actor: admin,
      action: 'FEATURE_FLAG_TOGGLED',
      entityType: 'FeatureFlag',
      entityId: updated.key,
      details: { enabled: updated.enabled },
    });
    return NextResponse.json({ flag: updated });
  }

  if (body.kind === 'CREATE_STAFF') {
    const admin = await requireAdmin('roles');
    if (!admin) return NextResponse.json({ error: 'Super Admin role management required' }, { status: 403 });

    const created = await prisma.user.create({
      data: {
        customerCode: `LOCK-STF-${Date.now().toString().slice(-4)}`,
        name: body.name,
        email: String(body.email).trim().toLowerCase(),
        emailVerified: true,
        passwordHash: hashPassword(body.password || 'LockoffStaff@2026'),
        role: body.role,
        status: 'ACTIVE',
        mfaEnabled: true,
        mfaSecret: '123456',
      },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    await logAudit({ actor: admin, action: 'ADMIN_STAFF_CREATED', entityType: 'User', entityId: created.id, details: { role: created.role } });
    return NextResponse.json({ staff: created }, { status: 201 });
  }

  if (body.kind === 'UPDATE_ROLE') {
    const admin = await requireAdmin('roles');
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const updated = await prisma.user.update({
      where: { id: body.userId },
      data: { role: body.role },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    await logAudit({ actor: admin, action: 'ADMIN_ROLE_UPDATED', entityType: 'User', entityId: updated.id, details: { role: body.role } });
    return NextResponse.json({ staff: updated });
  }

  return NextResponse.json({ error: 'Unsupported controls action' }, { status: 400 });
}
