import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.status !== 'PUBLISHED') notFound();

  return (
    <article className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <Link href="/blog" className="text-xs text-[#FF5100] font-bold uppercase hover:underline">
        ← Back to Blog
      </Link>
      <div>
        <span className="text-xs font-bold uppercase text-[#B6FF00]">{post.category}</span>
        <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">{post.title}</h1>
        <p className="text-xs text-zinc-400 mt-2">By {post.authorName}</p>
      </div>
      <div className="p-6 rounded-2xl bg-[#121212] border border-white/10 space-y-4 text-sm text-zinc-200 leading-relaxed whitespace-pre-line">
        {post.contentMarkdown}
      </div>
    </article>
  );
}
