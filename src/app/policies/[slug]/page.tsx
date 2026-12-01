import React from 'react';
import { CmsPageView } from '@/components/CmsPageView';

export const dynamic = 'force-dynamic';

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CmsPageView slug={slug} />;
}
