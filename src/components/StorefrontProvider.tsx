'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { StorefrontContextData } from '@/lib/storefront';

export interface CartItemDTO {
  id: string;
  variantId: string;
  quantity: number;
  savedForLater: boolean;
  variant: {
    id: string;
    sku: string;
    size: string;
    colorName: string;
    colorHex: string;
    stock: number;
    reservedStock: number;
    priceOverrideInr: number | null;
    product: {
      id: string;
      name: string;
      slug: string;
      sellingPriceInr: number;
      preOrderEnabled: boolean;
      images: Array<{ url: string; altText: string }>;
      collection: { name: string; slug: string; accentHex: string };
    };
  };
}

export interface CartDTO {
  id?: string;
  items: CartItemDTO[];
  savedItems: CartItemDTO[];
  couponCode: string | null;
  couponError?: string | null;
  subtotalInr: number;
  discountInr: number;
  shippingFeeInr: number;
  freeShippingThresholdInr?: number;
  totalInr: number;
}

export interface SessionUserDTO {
  id: string;
  customerCode: string;
  name: string;
  email: string;
  mobile: string | null;
  role: string;
  emailVerified: boolean;
  mobileVerified: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface StorefrontCtxValue {
  config: StorefrontContextData;
  cart: CartDTO;
  user: SessionUserDTO | null;
  wishlistIds: string[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  refreshCart: () => Promise<void>;
  refreshUser: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<boolean>;
  updateCartItem: (itemId: string, payload: { quantity?: number; savedForLater?: boolean }) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  toggleWishlist: (productId: string) => Promise<void>;
}

const StorefrontContext = createContext<StorefrontCtxValue | null>(null);

const EMPTY_CART: CartDTO = {
  items: [],
  savedItems: [],
  couponCode: null,
  subtotalInr: 0,
  discountInr: 0,
  shippingFeeInr: 0,
  totalInr: 0,
};

export function StorefrontProvider({
  initialConfig,
  children,
}: {
  initialConfig: StorefrontContextData;
  children: React.ReactNode;
}) {
  const [cart, setCart] = useState<CartDTO>(EMPTY_CART);
  const [user, setUser] = useState<SessionUserDTO | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCart(data.cart || EMPTY_CART);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user) {
          const wRes = await fetch('/api/wishlist', { cache: 'no-store' });
          if (wRes.ok) {
            const wData = await wRes.json();
            setWishlistIds((wData.items || []).map((i: { productId: string }) => i.productId));
          }
        } else {
          setWishlistIds([]);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshCart();
    refreshUser();
  }, [refreshCart, refreshUser]);

  const addToCart = useCallback(
    async (variantId: string, quantity = 1) => {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not add item to bag', 'error');
        return false;
      }
      setCart(data.cart);
      setCartOpen(true);
      notify('Added to your bag', 'success');
      return true;
    },
    [notify]
  );

  const updateCartItem = useCallback(
    async (itemId: string, payload: { quantity?: number; savedForLater?: boolean }) => {
      const res = await fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not update bag', 'error');
        return;
      }
      setCart(data.cart);
    },
    [notify]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        setCart(data.cart);
        notify('Removed from bag', 'info');
      }
    },
    [notify]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      const res = await fetch('/api/cart/coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Invalid coupon', 'error');
        return false;
      }
      await refreshCart();
      notify(code ? `Coupon ${code.toUpperCase()} applied` : 'Coupon removed', 'success');
      return true;
    },
    [notify, refreshCart]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Sign in to use wishlist', 'error');
        return;
      }
      setWishlistIds((prev) =>
        data.wishlisted ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
      );
      notify(data.wishlisted ? 'Saved to Wishlist' : 'Removed from Wishlist', 'info');
    },
    [notify]
  );

  return (
    <StorefrontContext.Provider
      value={{
        config: initialConfig,
        cart,
        user,
        wishlistIds,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        aiOpen,
        setAiOpen,
        notify,
        refreshCart,
        refreshUser,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        toggleWishlist,
      }}
    >
      {children}
      {/* Accessible Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md ${
              t.type === 'error'
                ? 'bg-red-950/95 border-red-500 text-red-100'
                : t.type === 'success'
                  ? 'bg-[#121212]/95 border-[#B6FF00] text-white'
                  : 'bg-[#242424]/95 border-white/20 text-white'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used inside StorefrontProvider');
  return ctx;
}
