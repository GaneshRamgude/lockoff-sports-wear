import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, logAudit } from '@/lib/auth';
import fs from 'node:fs/promises';
import path from 'node:path';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg', '.mp4']);

export async function GET() {
  const admin = await requireAdmin('media');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ assets });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin('media');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const folder = String(formData.get('folder') || 'general').replace(/[^a-z0-9_-]/gi, '');
  const altText = String(formData.get('altText') || '');

  if (!file) return NextResponse.json({ error: 'File required' }, { status: 400 });

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return NextResponse.json({ error: 'Only JPG, PNG, WebP, SVG, and MP4 files are allowed' }, { status: 400 });
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: 'File exceeds 15MB limit' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  // Basic SVG sanitization check against script tags
  if (ext === '.svg' && /<script/i.test(buffer.toString('utf8'))) {
    return NextResponse.json({ error: 'SVG contains disallowed script tags' }, { status: 400 });
  }

  const safeBase = path.basename(file.name, ext).replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
  const finalName = `${safeBase}-${Date.now()}${ext}`;
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, finalName), buffer);

  const url = `/uploads/${folder}/${finalName}`;
  const asset = await prisma.mediaAsset.create({
    data: {
      filename: finalName,
      url,
      folder,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      altText,
    },
  });

  await logAudit({ actor: admin, action: 'MEDIA_UPLOADED', entityType: 'MediaAsset', entityId: asset.id, details: { url } });
  return NextResponse.json({ asset }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin('media');
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return NextResponse.json({ error: 'Asset not found' }, { status: 404 });

  // Reference check before delete (Section 08)
  const [prodRef, bizRef] = await Promise.all([
    prisma.productImage.count({ where: { url: asset.url } }),
    prisma.businessSetting.count({ where: { OR: [{ logoUrl: asset.url }, { faviconUrl: asset.url }, { invoiceLogoUrl: asset.url }] } }),
  ]);

  if (prodRef > 0 || bizRef > 0) {
    return NextResponse.json(
      { error: 'Cannot delete asset while it is referenced by active products or brand logo settings.' },
      { status: 409 }
    );
  }

  await prisma.mediaAsset.delete({ where: { id } });
  await logAudit({ actor: admin, action: 'MEDIA_DELETED', entityType: 'MediaAsset', entityId: id, details: { url: asset.url } });
  return NextResponse.json({ deleted: true });
}
