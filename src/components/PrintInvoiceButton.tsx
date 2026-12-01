'use client';

import React from 'react';

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="px-4 py-2 rounded-md bg-[#080808] text-white text-xs font-bold uppercase"
    >
      Print / Save PDF
    </button>
  );
}
