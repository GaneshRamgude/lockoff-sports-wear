import React from 'react';
import { prisma } from '@/lib/prisma';

export async function CmsPageView({ slug }: { slug: string }) {
  const page = await prisma.cmsPage.findUnique({ where: { slug } });

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <h1 className="font-display text-4xl uppercase">Page Not Found</h1>
      </div>
    );
  }

  const lines = page.contentMarkdown.split('\n');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">{page.category}</span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1">{page.title}</h1>
        </div>
        <div className="text-right text-xs text-zinc-400">
          {page.status === 'DRAFT' && (
            <span className="inline-block px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold uppercase">
              Draft — Pending Owner Confirmation
            </span>
          )}
          {page.effectiveDate && <p className="mt-1">Effective: {page.effectiveDate}</p>}
        </div>
      </div>

      <div className="rounded-2xl bg-[#121212] border border-white/10 p-6 sm:p-8 space-y-3 text-sm text-zinc-200 leading-relaxed">
        {lines.map((line, i) => {
          if (line.startsWith('# ')) {
            return <h2 key={i} className="font-display text-3xl uppercase text-white pt-2">{line.slice(2)}</h2>;
          }
          if (line.startsWith('## ')) {
            return <h3 key={i} className="text-lg font-bold text-[#B6FF00] pt-3">{line.slice(3)}</h3>;
          }
          if (line.startsWith('### ')) {
            return <h4 key={i} className="text-base font-bold text-white pt-2">{line.slice(4)}</h4>;
          }
          if (line.startsWith('- ')) {
            return <li key={i} className="ml-5 list-disc text-zinc-300">{line.slice(2).replace(/\*\*/g, '')}</li>;
          }
          if (!line.trim()) return <div key={i} className="h-1" />;
          return <p key={i}>{line.replace(/\*\*/g, '')}</p>;
        })}

        {page.grievanceContact && (
          <div className="mt-6 pt-4 border-t border-white/10 text-xs text-zinc-400">
            <strong>Grievance Contact:</strong> {page.grievanceContact}
          </div>
        )}
      </div>
    </div>
  );
}
