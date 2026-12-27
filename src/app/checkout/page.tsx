"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";
import { IS_STATIC_EXPORT, staticPlaceSandboxOrder } from "@/lib/static-client";

interface ConfirmedOrder {
  orderNumber: string;
  email: string;
  totalCents: number;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  discountCents: number;
  paymentProvider: string;
  estimatedDelivery: string | null;
  items: {
    id: string;
    title: string;
    colorName: string;
    sizeName: string;
    quantity: number;
    totalCents: number;
  }[];
}

export default function CheckoutPage() {
  const { cart, refreshCart, user, showToast } = useStore();
  const [stripeAvailable, setStripeAvailable] = useState(false);

  const [email, setEmail] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [lastName, setLastName] = useState<string | null>(null);
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("US");
  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">("standard");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "sandbox">("sandbox");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);

  const resolvedEmail = email ?? user?.email ?? "";
  const resolvedPhone = phone ?? user?.phone ?? "";
  const resolvedFirstName = firstName ?? user?.firstName ?? "";
  const resolvedLastName = lastName ?? user?.lastName ?? "";

  useEffect(() => {
    if (IS_STATIC_EXPORT) return;
    fetch("/api/checkout")
      .then((r) => r.json())
      .then((d) => {
        setStripeAvailable(Boolean(d.stripeEnabled));
        if (d.stripeEnabled) setPaymentMethod("card");
      })
      .catch(() => {});
  }, []);

  const shippingFeeCents =
    shippingMethod === "express"
      ? 2200
      : cart.subtotalCents - cart.discountCents >= cart.freeShippingThresholdCents
      ? 0
      : 800;
  const discountedSub = Math.max(0, cart.subtotalCents - cart.discountCents);
  const taxCents = Math.round((discountedSub * 825) / 10000);
  const finalTotalCents = discountedSub + shippingFeeCents + taxCents;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.items.length === 0) return;

    setSubmitting(true);
    try {
      if (IS_STATIC_EXPORT) {
        const res = await staticPlaceSandboxOrder({
          email: resolvedEmail,
          shippingMethod,
        });
        if (!res.ok) {
          showToast(res.error);
          setSubmitting(false);
          return;
        }
        setConfirmedOrder(res.order);
        await refreshCart();
        return;
      }

      const payload = {
        email: resolvedEmail,
        phone: resolvedPhone,
        shippingAddress: {
          firstName: resolvedFirstName,
          lastName: resolvedLastName,
          line1,
          line2,
          city,
          state: stateCode,
          postalCode,
          country,
          phone: resolvedPhone,
        },
        billingSameAsShipping: true,
        shippingMethod,
        paymentMethod: stripeAvailable ? paymentMethod : "sandbox",
        notes,
      };

      const intentRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_intent", payload }),
      });
      const intentData = await intentRes.json();
      if (!intentRes.ok) {
        showToast(intentData.error || "Checkout validation failed");
        setSubmitting(false);
        return;
      }

      const confirmRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          payload,
          paymentIntentId: intentData.paymentIntentId,
          sandboxSignature: intentData.sandboxSignature,
        }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) {
        showToast(confirmData.error || "Payment verification failed");
        setSubmitting(false);
        return;
      }

      setConfirmedOrder(confirmData.order);
      await refreshCart();
    } catch {
      showToast("Network error during checkout");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-16 px-6">
        <div className="max-w-2xl mx-auto bg-white border border-[#E8DDD2] p-8 sm:p-12 space-y-6">
          <div className="flex items-center gap-3 text-[#642E3D]">
            <CheckCircle2 className="w-7 h-7" />
            <span className="text-xs uppercase tracking-[0.22em]">Order Confirmed</span>
          </div>
          <h1 className="font-editorial text-4xl font-light">
            Thank you for your SYRN order
          </h1>
          <p className="text-sm text-[#302723]/80">
            Order <strong>{confirmedOrder.orderNumber}</strong> has been confirmed and verified.
            A confirmation receipt has been dispatched to <strong>{confirmedOrder.email}</strong>.
          </p>

          <div className="border-t border-b border-[#E8DDD2] py-5 space-y-3">
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.title} ({item.colorName} / {item.sizeName}) × {item.quantity}
                </span>
                <span className="font-medium">{formatPrice(item.totalCents, true)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#302723]/70">Estimated Delivery</span>
              <span>{confirmedOrder.estimatedDelivery || "4–6 business days"}</span>
            </div>
            <div className="flex justify-between font-medium text-base pt-2 border-t border-[#E8DDD2]">
              <span>Total Paid</span>
              <span>{formatPrice(confirmedOrder.totalCents, true)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/orders/track?orderNumber=${encodeURIComponent(confirmedOrder.orderNumber)}&email=${encodeURIComponent(confirmedOrder.email)}`}
              className="px-7 py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Track This Order
            </Link>
            <Link
              href="/collections/all"
              className="px-7 py-3.5 border border-[#302723] text-xs uppercase tracking-[0.2em]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[80vh] py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-6 lg:px-10">
        <div className="mb-10 pb-6 border-b border-[#E8DDD2] flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-1">
              Encrypted Atelier Checkout
            </p>
            <h1 className="font-editorial text-4xl font-light">Complete Your Order</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#302723]/70">
            <Lock className="w-3.5 h-3.5 text-[#642E3D]" /> Server-Verified Pricing
          </span>
        </div>

        {cart.items.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-12 text-center space-y-4">
            <p className="font-editorial text-3xl">Your bag is empty</p>
            <Link
              href="/collections/all"
              className="inline-block px-8 py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-8">
              {/* Contact */}
              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">1. Contact Information</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    id="checkout-email"
                    name="email"
                    autoComplete="email"
                    type="email"
                    required
                    value={resolvedEmail}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    id="checkout-phone"
                    name="phone"
                    autoComplete="tel"
                    type="tel"
                    required
                    value={resolvedPhone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">2. Shipping Address</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    id="checkout-firstName"
                    name="firstName"
                    autoComplete="given-name"
                    type="text"
                    required
                    value={resolvedFirstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    id="checkout-lastName"
                    name="lastName"
                    autoComplete="family-name"
                    type="text"
                    required
                    value={resolvedLastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                </div>
                <input
                  id="checkout-line1"
                  name="addressLine1"
                  autoComplete="address-line1"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Street address"
                  className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <input
                  id="checkout-line2"
                  name="addressLine2"
                  autoComplete="address-line2"
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Apartment, suite, unit (optional)"
                  className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <input
                    id="checkout-city"
                    name="city"
                    autoComplete="address-level2"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="col-span-2 sm:col-span-1 px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    id="checkout-state"
                    name="state"
                    autoComplete="address-level1"
                    type="text"
                    required
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    placeholder="State"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    id="checkout-postalCode"
                    name="postalCode"
                    autoComplete="postal-code"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="ZIP Code"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    id="checkout-country"
                    name="country"
                    autoComplete="country"
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                </div>
              </div>

              {/* Shipping Method */}
              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">3. Shipping Method</h2>
                <label className="flex items-center justify-between p-4 border border-[#E8DDD2] cursor-pointer hover:border-[#302723]">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === "standard"}
                      onChange={() => setShippingMethod("standard")}
                      className="accent-[#642E3D]"
                    />
                    <div>
                      <p className="text-sm font-medium">Standard Ground Shipping</p>
                      <p className="text-xs text-[#302723]/65">4–6 business days (Free over $75)</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium">
                    {discountedSub >= cart.freeShippingThresholdCents ? "Free" : "$8.00"}
                  </span>
                </label>

                <label className="flex items-center justify-between p-4 border border-[#E8DDD2] cursor-pointer hover:border-[#302723]">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === "express"}
                      onChange={() => setShippingMethod("express")}
                      className="accent-[#642E3D]"
                    />
                    <div>
                      <p className="text-sm font-medium">Express Priority Air</p>
                      <p className="text-xs text-[#302723]/65">2–3 business days</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium">$22.00</span>
                </label>
              </div>

              {/* Payment Verification */}
              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">4. Payment Verification</h2>
                <div className="p-4 bg-[#F8F5F0] border border-[#E8DDD2] text-xs space-y-2">
                  <div className="flex items-center gap-2 font-medium text-[#642E3D]">
                    <ShieldCheck className="w-4 h-4" />
                    {stripeAvailable
                      ? "Stripe Live Server PaymentIntent Ready"
                      : "Server-Signed Sandbox Payment Verification Active (Add STRIPE_SECRET_KEY in .env for live Stripe charges)"}
                  </div>
                  <p className="text-[#302723]/75">
                    Totals, discounts, taxes, and variant availability are verified strictly server-side against PostgreSQL before order confirmation.
                  </p>
                </div>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery or gift note..."
                  className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5 bg-white border border-[#E8DDD2] p-6 space-y-5 lg:sticky lg:top-28">
              <h2 className="font-editorial text-2xl border-b border-[#E8DDD2] pb-3">
                Order Summary
              </h2>
              <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                {cart.items.map((item) => {
                  const img =
                    item.variant.cloudinaryUrl ||
                    item.variant.imageUrl ||
                    item.product.media[0]?.cloudinaryUrl ||
                    item.product.media[0]?.url;
                  return (
                    <div key={item.id} className="flex items-center gap-3 text-sm">
                      <div className="relative w-14 h-20 bg-[#E8DDD2]/50 shrink-0 overflow-hidden">
                        {img && (
                          <Image
                            src={getOptimizedImageUrl(img, null, null, 200)}
                            alt={item.product.title}
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-editorial text-lg leading-tight truncate">
                          {item.product.title}
                        </p>
                        <p className="text-xs text-[#302723]/65">
                          {item.variant.colorName} / {item.variant.sizeName} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium">
                        {formatPrice(item.variant.priceCents * item.quantity, true)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#E8DDD2] pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Subtotal</span>
                  <span>{formatPrice(cart.subtotalCents, true)}</span>
                </div>
                {cart.discountCents > 0 && (
                  <div className="flex justify-between text-[#642E3D]">
                    <span>Discount</span>
                    <span>-{formatPrice(cart.discountCents, true)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Shipping</span>
                  <span>{shippingFeeCents === 0 ? "Free" : formatPrice(shippingFeeCents, true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#302723]/75">Tax (8.25%)</span>
                  <span>{formatPrice(taxCents, true)}</span>
                </div>
                <div className="flex justify-between font-medium text-lg pt-3 border-t border-[#E8DDD2]">
                  <span>Total</span>
                  <span>{formatPrice(finalTotalCents, true)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-[#642E3D] hover:bg-[#302723] disabled:opacity-50 text-[#F8F5F0] text-xs uppercase tracking-[0.22em] font-medium transition-colors"
              >
                {submitting
                  ? "Verifying & Placing Order..."
                  : `Place Order — ${formatPrice(finalTotalCents, true)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
