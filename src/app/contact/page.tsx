import React from 'react';
import { CmsPageView } from '@/components/CmsPageView';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  return <CmsPageView slug="contact" />;
}
