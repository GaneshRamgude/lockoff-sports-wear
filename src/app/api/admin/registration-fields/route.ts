import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('registration_fields');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const fields = await prisma.registrationField.findMany({ orderBy: { sortOrder: 'asc' } });
  return NextResponse.json({ fields });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('registration_fields');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  const key = String(body.key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  if (!key || !body.label) {
    return NextResponse.json({ error: 'key and label required' }, { status: 400 });
  }

  const field = await prisma.registrationField.create({
    data: {
      key,
      label: body.label,
      fieldType: body.fieldType || 'TEXT',
      step: Number(body.step || 3),
      requirement: body.requirement || 'OPTIONAL',
      optionsJson: body.options ? JSON.stringify(body.options) : null,
      placeholder: body.placeholder || null,
      isCore: false,
      sortOrder: Number(body.sortOrder || 50),
    },
  });

  await logAudit({ actor: admin, action: 'REG_FIELD_CREATED', entityType: 'RegistrationField', entityId: field.id });
  return NextResponse.json({ field }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('registration_fields');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const existing = await prisma.registrationField.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: 'Field not found' }, { status: 404 });

  // Protect core identity fields from being hidden (Section 09)
  if (existing.isCore && body.requirement === 'HIDDEN') {
    return NextResponse.json({ error: 'Core identity fields cannot be hidden' }, { status: 400 });
  }

  const updated = await prisma.registrationField.update({
    where: { id: body.id },
    data: {
      ...(body.label !== undefined ? { label: body.label } : {}),
      ...(body.requirement !== undefined ? { requirement: body.requirement } : {}),
      ...(body.step !== undefined ? { step: Number(body.step) } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: Number(body.sortOrder) } : {}),
    },
  });

  await logAudit({ actor: admin, action: 'REG_FIELD_UPDATED', entityType: 'RegistrationField', entityId: updated.id });
  return NextResponse.json({ field: updated });
}
