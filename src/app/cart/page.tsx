"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, applyCoupon } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState<string | null>(null);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponErr(null);
    const res = await applyCoupon(couponInput.trim() || null);
    if (!res.ok) setCouponErr(res.error || "Invalid promo code");
    else setCouponInput("");
  };

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-6 lg:px-10">
        <div className="mb-10 border-b border-[#E8DDD2] pb-6">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-2">
            Shopping Bag
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            Your Selection ({cart.itemCount})
          </h1>
        </div>

        {cart.items.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-12 text-center space-y-4">
            <p className="font-editorial text-3xl">Your bag is currently empty</p>
            <p className="text-sm text-[#302723]/70">
              Explore our curated lingerie, 44-size bras, and effortless loungewear.
            </p>
            <Link
              href="/collections/all"
              className="inline-block px-8 py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.22em]"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-4">
              {cart.items.map((item) => {
                const rawImg =
                  item.variant.cloudinaryUrl ||
                  item.variant.imageUrl ||
                  item.product.media[0]?.cloudinaryUrl ||
                  item.product.media[0]?.url;
                const imgUrl = getOptimizedImageUrl(rawImg, null, null, 360);

                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E8DDD2] p-5 flex gap-5"
                  >
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="relative w-24 h-36 bg-[#E8DDD2]/40 shrink-0 overflow-hidden"
                    >
                      {imgUrl && (
                        <Image
                          src={imgUrl}
                          alt={item.product.title}
                          fill
                          sizes="96px"
                          className="object-cover object-top"
                        />
                      )}
                    </Link>

                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex justify-between gap-4">
                        <div>
                          <Link
                            href={`/products/${item.product.slug}`}
                            className="font-editorial text-2xl hover:text-[#642E3D]"
                          >
                            {item.product.title}
                          </Link>
                          <p className="text-xs text-[#302723]/70 mt-1">
                            Color: {item.variant.colorName} · Size: {item.variant.sizeName}
                          </p>
                          <p className="text-[11px] text-[#302723]/45 mt-0.5">
                            SKU: {item.variant.sku}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeCartItem(item.id)}
                          aria-label="Remove item"
                          className="text-[#302723]/45 hover:text-[#642E3D] self-start p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-4">
                        <div className="inline-flex items-center border border-[#302723]/25">
                          <button
                            type="button"
                            onClick={() => void updateCartItem(item.id, item.quantity - 1)}
                            className="p-2 hover:bg-[#E8DDD2]/40"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-4 text-sm">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => void updateCartItem(item.id, item.quantity + 1)}
                            className="p-2 hover:bg-[#E8DDD2]/40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-base font-medium">
                          {formatPrice(item.variant.priceCents * item.quantity, true)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 bg-white border border-[#E8DDD2] p-6 space-y-5 lg:sticky lg:top-28">
              <h2 className="font-editorial text-2xl border-b border-[#E8DDD2] pb-3">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code"
                  className="flex-1 px-3 py-2 text-xs border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 border border-[#302723] text-xs uppercase tracking-wider hover:bg-[#302723] hover:text-white"
                >
                  Apply
                </button>
              </form>
              {couponErr && <p className="text-xs text-[#642E3D]">{couponErr}</p>}

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Subtotal</span>
                  <span>{formatPrice(cart.subtotalCents, true)}</span>
                </div>
                {cart.discountCents > 0 && (
                  <div className="flex justify-between text-[#642E3D]">
                    <span>Discount ({cart.appliedCoupon?.code})</span>
                    <span>-{formatPrice(cart.discountCents, true)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Shipping</span>
                  <span>
                    {cart.shippingCents === 0
                      ? "Complimentary"
                      : formatPrice(cart.shippingCents, true)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Estimated Tax</span>
                  <span>{formatPrice(cart.taxCents, true)}</span>
                </div>
                <div className="flex justify-between font-medium text-base pt-3 border-t border-[#E8DDD2]">
                  <span>Total</span>
                  <span>{formatPrice(cart.totalCents, true)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-4 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] flex items-center justify-center gap-2 transition-colors"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
