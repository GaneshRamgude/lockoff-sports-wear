import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function BlogIndexPage() {
  const posts = await prisma.blogPost.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">LOCKOFF Journal</p>
        <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">Fitness & Culture Blog</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="rounded-2xl bg-[#121212] border border-white/10 overflow-hidden hover:border-[#FF5100] transition flex flex-col"
          >
            <div className="h-48 bg-[#1B1B1B] flex items-center justify-center p-6">
              <img src={post.coverImageUrl || '/assets/products/performance-tshirt.png'} alt={post.title} className="h-36 object-contain" />
            </div>
            <div className="p-6 space-y-2">
              <span className="text-[11px] font-bold uppercase text-[#B6FF00]">{post.category}</span>
              <h2 className="text-xl font-bold text-white">{post.title}</h2>
              <p className="text-xs text-zinc-400">{post.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
