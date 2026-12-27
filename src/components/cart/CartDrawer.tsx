"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartItem,
    removeCartItem,
    applyCoupon,
  } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMsg(null);
    const res = await applyCoupon(couponInput.trim() || null);
    if (!res.ok) {
      setCouponMsg(res.error || "Invalid promo code");
    } else {
      setCouponInput("");
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] bg-[#302723]/55 backdrop-blur-xs flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#F8F5F0] text-[#302723] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#E8DDD2] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#642E3D]" />
                <h2 className="font-editorial text-2xl">Your Bag ({cart.itemCount})</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
                className="p-1.5 hover:text-[#642E3D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            <div className="px-6 py-3.5 bg-[#E8DDD2]/55 border-b border-[#E8DDD2]">
              <p className="text-xs text-[#302723] mb-2">
                {cart.remainingForFreeShippingCents === 0 && cart.itemCount > 0
                  ? "Complimentary standard US shipping unlocked."
                  : `Add ${formatPrice(cart.remainingForFreeShippingCents, true)} more for complimentary US shipping.`}
              </p>
              <div className="w-full h-1.5 bg-[#F8F5F0] overflow-hidden">
                <div
                  className="h-full bg-[#642E3D] transition-all duration-500"
                  style={{ width: `${cart.freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.items.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <p className="font-editorial text-2xl">Your bag is empty</p>
                  <p className="text-sm text-[#302723]/65">
                    Explore our sculpted lace, bras in 44 sizes, and featherlight loungewear.
                  </p>
                  <Link
                    href="/collections/bestsellers"
                    onClick={() => setCartOpen(false)}
                    className="inline-block px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                  >
                    Shop Bestsellers
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => {
                  const rawImg =
                    item.variant.cloudinaryUrl ||
                    item.variant.imageUrl ||
                    item.product.media[0]?.cloudinaryUrl ||
                    item.product.media[0]?.url;
                  const imgUrl = getOptimizedImageUrl(rawImg, null, null, 320);

                  return (
                    <div
                      key={item.id}
                      className="flex gap-4 pb-5 border-b border-[#E8DDD2]"
                    >
                      <Link
                        href={`/products/${item.product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="relative w-20 h-28 bg-[#E8DDD2]/50 shrink-0 overflow-hidden"
                      >
                        {imgUrl && (
                          <Image
                            src={imgUrl}
                            alt={item.product.title}
                            fill
                            sizes="80px"
                            className="object-cover object-top"
                          />
                        )}
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.product.slug}`}
                              onClick={() => setCartOpen(false)}
                              className="font-editorial text-lg leading-tight hover:text-[#642E3D]"
                            >
                              {item.product.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => void removeCartItem(item.id)}
                              aria-label="Remove item"
                              className="text-[#302723]/45 hover:text-[#642E3D] p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-[#302723]/70 mt-1">
                            {item.variant.colorName} / Size {item.variant.sizeName}
                          </p>
                          <p className="text-[10px] text-[#302723]/45 tracking-wider">
                            SKU: {item.variant.sku}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="inline-flex items-center border border-[#302723]/25 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                void updateCartItem(item.id, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              className="p-1.5 hover:bg-[#E8DDD2]/50"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void updateCartItem(item.id, item.quantity + 1)
                              }
                              aria-label="Increase quantity"
                              className="p-1.5 hover:bg-[#E8DDD2]/50"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-sm font-medium">
                            {formatPrice(item.variant.priceCents * item.quantity, true)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals */}
            {cart.items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#E8DDD2] space-y-4">
                <form onSubmit={handleCouponSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#302723]/45" />
                    <input
                      id="cart-coupon-code"
                      name="couponCode"
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={
                        cart.appliedCoupon
                          ? `Applied: ${cart.appliedCoupon.code}`
                          : "Promo code (e.g. WELCOME15)"
                      }
                      className="w-full pl-8 pr-3 py-2 text-xs border border-[#E8DDD2] bg-[#F8F5F0] focus:outline-none focus:border-[#302723]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-[11px] uppercase tracking-[0.18em] border border-[#302723] hover:bg-[#302723] hover:text-[#F8F5F0] transition-colors"
                  >
                    Apply
                  </button>
                </form>
                {couponMsg && <p className="text-xs text-[#642E3D]">{couponMsg}</p>}
                {cart.appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-[#642E3D]">
                    <span>Promo: {cart.appliedCoupon.code}</span>
                    <button
                      type="button"
                      onClick={() => void applyCoupon(null)}
                      className="underline"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#302723]/75">
                    <span>Subtotal</span>
                    <span>{formatPrice(cart.subtotalCents, true)}</span>
                  </div>
                  {cart.discountCents > 0 && (
                    <div className="flex justify-between text-[#642E3D]">
                      <span>Discount</span>
                      <span>-{formatPrice(cart.discountCents, true)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#302723]/75">
                    <span>Estimated Shipping</span>
                    <span>
                      {cart.shippingCents === 0
                        ? "Complimentary"
                        : formatPrice(cart.shippingCents, true)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium text-base pt-2 border-t border-[#E8DDD2]">
                    <span>Estimated Total</span>
                    <span>{formatPrice(cart.totalCents, true)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="py-3 text-center border border-[#302723] text-xs uppercase tracking-[0.18em] hover:bg-[#E8DDD2]/50 transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="py-3 text-center bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.18em] hover:bg-[#642E3D] transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
