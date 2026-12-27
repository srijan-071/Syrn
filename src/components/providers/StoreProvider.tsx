"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  IS_STATIC_EXPORT,
  staticAddToCart,
  staticApplyCoupon,
  staticGetCartState,
  staticGetCurrentUser,
  staticGetWishlistIds,
  staticRemoveCartItem,
  staticToggleWishlist,
  staticUpdateCartItem,
} from "@/lib/static-client";

export interface CartItemView {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  product: {
    id: string;
    slug: string;
    title: string;
    category: string;
    media: { url: string; cloudinaryUrl: string | null }[];
  };
  variant: {
    id: string;
    sku: string;
    colorwayId: string;
    colorName: string;
    sizeName: string;
    priceCents: number;
    compareAtPriceCents: number | null;
    inventoryQty: number;
    available: boolean;
    imageUrl: string | null;
    cloudinaryUrl: string | null;
  };
}

export interface CartSummary {
  items: CartItemView[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  appliedCoupon: { code: string; description: string | null } | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  remainingForFreeShippingCents: number;
  freeShippingProgress: number;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
}

interface StoreContextValue {
  cart: CartSummary;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  wishlistIds: string[];
  user: AuthUser | null;
  toast: string | null;
  showToast: (msg: string) => void;
  refreshCart: () => Promise<void>;
  refreshUser: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateCartItem: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<{ ok: boolean; error?: string }>;
  toggleWishlist: (productId: string, variantId?: string) => Promise<void>;
}

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotalCents: 0,
  discountCents: 0,
  appliedCoupon: null,
  shippingCents: 0,
  taxCents: 0,
  totalCents: 0,
  freeShippingThresholdCents: 7500,
  remainingForFreeShippingCents: 7500,
  freeShippingProgress: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    if (IS_STATIC_EXPORT) {
      setCart(await staticGetCartState());
      return;
    }
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        setCart(await res.json());
      }
    } catch {
      // ignore initial hydration error
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (IS_STATIC_EXPORT) {
      setUser(staticGetCurrentUser());
      return;
    }
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (IS_STATIC_EXPORT) {
      staticGetCartState().then((d) => {
        if (!active) return;
        setCart(d);
        setWishlistIds(staticGetWishlistIds());
        setUser(staticGetCurrentUser());
      });
      return () => {
        active = false;
      };
    }
    fetch("/api/cart", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setCart(d);
      })
      .catch(() => {});
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setWishlistIds(d.productIds || []);
      })
      .catch(() => {});
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setUser(d.user || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const addToCart = useCallback(
    async (variantId: string, quantity = 1, openDrawer = true): Promise<boolean> => {
      if (IS_STATIC_EXPORT) {
        const res = await staticAddToCart(variantId, quantity);
        if (!res.ok) {
          showToast(res.error);
          return false;
        }
        setCart(res.cart);
        if (openDrawer) setCartOpen(true);
        else showToast("Added to your bag");
        return true;
      }
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to add item");
        return false;
      }
      setCart(data);
      if (openDrawer) setCartOpen(true);
      else showToast("Added to your bag");
      return true;
    },
    [showToast]
  );

  const updateCartItem = useCallback(
    async (itemId: string, quantity: number) => {
      if (IS_STATIC_EXPORT) {
        const res = await staticUpdateCartItem(itemId, quantity);
        setCart(res.cart);
        return;
      }
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update quantity");
        return;
      }
      setCart(data);
    },
    [showToast]
  );

  const removeCartItem = useCallback(async (itemId: string) => {
    if (IS_STATIC_EXPORT) {
      setCart(await staticRemoveCartItem(itemId));
      return;
    }
    const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCart(await res.json());
    }
  }, []);

  const applyCoupon = useCallback(async (code: string | null) => {
    if (IS_STATIC_EXPORT) {
      const res = await staticApplyCoupon(code);
      if (!res.ok) return { ok: false, error: res.error };
      setCart(res.cart);
      return { ok: true };
    }
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: code }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || "Invalid promo code" };
    }
    setCart(data);
    return { ok: true };
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string, variantId?: string) => {
      const wasIn = wishlistIds.includes(productId);
      if (IS_STATIC_EXPORT) {
        const nextIds = staticToggleWishlist(productId);
        setWishlistIds(nextIds);
        showToast(wasIn ? "Removed from wishlist" : "Saved to wishlist");
        return;
      }
      setWishlistIds((prev) =>
        wasIn ? prev.filter((id) => id !== productId) : [productId, ...prev]
      );
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId }),
      });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds(data.productIds || []);
        showToast(wasIn ? "Removed from wishlist" : "Saved to wishlist");
      }
    },
    [wishlistIds, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        wishlistIds,
        user,
        toast,
        showToast,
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
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[90] bg-[#302723] text-[#F8F5F0] px-5 py-3 text-xs tracking-wider uppercase shadow-2xl border border-[#C49B98]/30 animate-fade-in"
        >
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
