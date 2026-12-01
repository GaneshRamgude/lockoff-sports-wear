'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Sparkles, Send, MessageCircle } from 'lucide-react';
import { useStorefront } from './StorefrontProvider';

interface AssistantMsg {
  role: 'user' | 'assistant';
  text: string;
  products?: Array<{ name: string; slug: string; price: number; collection: string; totalStock: number }>;
}

export function AiAssistantDrawer() {
  const { config, aiOpen, setAiOpen } = useStorefront();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMsg[]>([
    {
      role: 'assistant',
      text: 'Hey athlete! Ask me about Entry Ramp (₹799–₹1,999), The Upgrade (₹2,499–₹5,999), sizing, or Mumbai shipping.',
    },
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const q = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);

    const res = await fetch('/api/ai-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: q }),
    });
    const data = await res.json();
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', text: data.reply || 'Let me check our catalogue.', products: data.products || [] },
    ]);
  };

  return (
    <>
      {/* Floating WhatsApp Support Widget (when enabled and phone configured) */}
      {config.flags.whatsapp !== false && config.business.whatsappNumber && (
        <a
          href={`https://wa.me/${config.business.whatsappNumber.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-500 text-black font-bold text-xs shadow-xl hover:bg-emerald-400 transition no-print"
        >
          <MessageCircle className="w-4 h-4" /> WhatsApp Support
        </a>
      )}

      {aiOpen && (
        <div className="fixed bottom-4 right-4 z-[85] w-full max-w-sm rounded-2xl bg-[#121212] border border-white/20 shadow-2xl overflow-hidden flex flex-col max-h-[520px] no-print">
          <div className="p-3.5 bg-[#1B1B1B] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B6FF00]" />
              <span className="text-xs font-bold uppercase tracking-wider text-white">LOCKOFF Gear Assistant</span>
            </div>
            <button type="button" onClick={() => setAiOpen(false)} aria-label="Close assistant" className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((m, idx) => (
              <div key={idx} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block rounded-xl px-3 py-2 max-w-[88%] ${
                    m.role === 'user' ? 'bg-[#FF5100] text-black font-medium' : 'bg-[#202020] text-zinc-200'
                  }`}
                >
                  {m.text}
                </div>
                {m.products && m.products.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {m.products.map((p) => (
                      <Link
                        key={p.slug}
                        href={`/product/${p.slug}`}
                        onClick={() => setAiOpen(false)}
                        className="block p-2 rounded-lg bg-black/60 border border-white/10 hover:border-[#B6FF00] text-left"
                      >
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-[11px] text-zinc-400">
                          {p.collection} • ₹{p.price.toLocaleString('en-IN')} • {p.totalStock > 0 ? `${p.totalStock} in stock` : 'Out of stock'}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="p-2.5 border-t border-white/10 flex gap-2 bg-[#0E0E0E]">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Entry Ramp, Upgrade, sizing..."
              className="flex-1 rounded-lg bg-[#1A1A1A] border border-white/15 px-3 py-2 text-xs text-white outline-none"
            />
            <button type="submit" aria-label="Send message" className="p-2 rounded-lg bg-[#B6FF00] text-black">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
