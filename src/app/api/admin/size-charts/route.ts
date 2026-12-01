import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin('size_charts');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const charts = await prisma.sizeChart.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json({ charts });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('size_charts');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await req.json();
  const chart = await prisma.sizeChart.create({
    data: {
      name: body.name,
      slug: body.slug,
      unit: body.unit || 'CM',
      fitType: body.fitType || 'Regular Athletic',
      tolerance: body.tolerance || '+/- 1.5 cm',
      rowsJson: typeof body.rowsJson === 'string' ? body.rowsJson : JSON.stringify(body.rows || []),
      guideImageUrl: body.guideImageUrl || null,
      recommendationRulesJson: body.recommendationRulesJson || null,
    },
  });
  await logAudit({ actor: admin, action: 'SIZE_CHART_CREATED', entityType: 'SizeChart', entityId: chart.id });
  return NextResponse.json({ chart }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin('size_charts');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  const chart = await prisma.sizeChart.update({
    where: { id: body.id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.unit !== undefined ? { unit: body.unit } : {}),
      ...(body.fitType !== undefined ? { fitType: body.fitType } : {}),
      ...(body.tolerance !== undefined ? { tolerance: body.tolerance } : {}),
      ...(body.rowsJson !== undefined ? { rowsJson: body.rowsJson } : {}),
      ...(body.guideImageUrl !== undefined ? { guideImageUrl: body.guideImageUrl } : {}),
    },
  });
  await logAudit({ actor: admin, action: 'SIZE_CHART_UPDATED', entityType: 'SizeChart', entityId: chart.id });
  return NextResponse.json({ chart });
}
