import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { MapPin, Play } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const items = await prisma.communityItem.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#B6FF00]">Mumbai-First Community</p>
        <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">
          Gyms, Run Clubs & Shoppable Reels
        </h1>
        <p className="text-sm text-zinc-300 max-w-2xl mt-2">
          Built with local launch pads in Andheri West, creators, athletes, and community run clubs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item) => {
          let linked: string[] = [];
          try {
            linked = JSON.parse(item.linkedProductSlugsJson);
          } catch {
            linked = [];
          }
          return (
            <div key={item.id} className="rounded-2xl bg-[#121212] border border-white/15 overflow-hidden flex flex-col">
              <div className="aspect-video bg-[#1B1B1B] relative flex items-center justify-center p-4">
                <img src={item.mediaUrl || '/assets/products/performance-tshirt.png'} alt={item.title} className="h-32 object-contain" />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-black/80 text-[#B6FF00] text-[10px] font-bold uppercase flex items-center gap-1">
                  {item.type === 'REEL' && <Play className="w-3 h-3" />} {item.type}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">{item.title}</h2>
                  <p className="text-xs text-zinc-400 mt-1">{item.subtitle}</p>
                  {item.location && (
                    <p className="text-xs text-[#FF5100] mt-2 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {item.location}
                    </p>
                  )}
                </div>
                {linked.length > 0 && (
                  <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
                    {linked.map((slug) => (
                      <Link key={slug} href={`/product/${slug}`} className="px-2.5 py-1 rounded bg-white/5 text-[11px] text-zinc-200 hover:text-[#B6FF00]">
                        Shop {slug.replace(/-/g, ' ')} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
