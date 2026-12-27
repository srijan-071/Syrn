"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { IS_STATIC_EXPORT, staticTrackOrder } from "@/lib/static-client";

interface TrackedOrder {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  trackingUrl: string | null;
  estimatedDelivery: string | null;
  totalCents: number;
  createdAt: string;
  items: {
    id: string;
    title: string;
    colorName: string;
    sizeName: string;
    quantity: number;
    totalCents: number;
  }[];
}

function TrackContent() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get("orderNumber") || "");
  const [email, setEmail] = useState(sp.get("email") || "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (ordNo: string, em: string) => {
    if (!ordNo || !em) return;
    setLoading(true);
    setError(null);
    try {
      if (IS_STATIC_EXPORT) {
        const found = staticTrackOrder(ordNo, em);
        if (!found) {
          setOrder(null);
          setError("Order not found in this browser's GitHub Pages checkout history.");
        } else {
          setOrder(found);
        }
        return;
      }
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(ordNo)}&email=${encodeURIComponent(em)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Order not found");
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrd = sp.get("orderNumber");
    const qEmail = sp.get("email");
    if (!qOrd || !qEmail) return;
    let active = true;
    if (IS_STATIC_EXPORT) {
      Promise.resolve().then(() => {
        if (!active) return;
        const found = staticTrackOrder(qOrd, qEmail);
        if (found) {
          setOrder(found);
          setError(null);
        } else {
          setOrder(null);
          setError("Order not found in this browser's GitHub Pages checkout history.");
        }
      });
      return () => {
        active = false;
      };
    }
    fetch(
      `/api/orders/track?orderNumber=${encodeURIComponent(qOrd)}&email=${encodeURIComponent(qEmail)}`
    )
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setOrder(null);
          setError(data.error || "Order not found");
        } else {
          setOrder(data.order);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sp]);

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-16 px-6">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <PackageSearch className="w-8 h-8 text-[#642E3D] mx-auto" />
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            Track Your Order
          </h1>
          <p className="text-sm text-[#302723]/75">
            Enter your SYRN order number and checkout email for live fulfillment & courier tracking.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(orderNumber, email);
          }}
          className="bg-white border border-[#E8DDD2] p-6 sm:p-8 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Order number (e.g. SYRN-123456)"
              className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Checkout email address"
              className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
          >
            {loading ? "Locating..." : "Track Order"}
          </button>
        </form>

        {error && (
          <div className="p-4 bg-white border border-[#642E3D]/40 text-sm text-[#642E3D] text-center">
            {error}
          </div>
        )}

        {order && (
          <div className="bg-white border border-[#E8DDD2] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#E8DDD2] pb-4">
              <div>
                <p className="font-medium text-lg">{order.orderNumber}</p>
                <p className="text-xs text-[#302723]/60">
                  Placed {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className="px-3 py-1 bg-[#E8DDD2] text-xs uppercase tracking-widest text-[#642E3D] font-medium">
                {order.orderStatus}
              </span>
            </div>

            {order.trackingNumber ? (
              <div className="p-4 bg-[#F8F5F0] border border-[#E8DDD2] text-sm space-y-1">
                <p>
                  Carrier: <strong>{order.trackingCarrier || "Standard"}</strong>
                </p>
                <p>
                  Tracking Number: <strong>{order.trackingNumber}</strong>
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#302723]/75">
                Your order is in atelier preparation. Estimated delivery:{" "}
                <strong>{order.estimatedDelivery || "4–6 business days"}</strong>.
              </p>
            )}

            <div className="space-y-2 border-t border-[#E8DDD2] pt-4 text-sm">
              {order.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.title} ({it.colorName} / {it.sizeName}) × {it.quantity}
                  </span>
                  <span>{formatPrice(it.totalCents, true)}</span>
                </div>
              ))}
              <div className="flex justify-between font-medium pt-3 border-t border-[#E8DDD2]">
                <span>Total</span>
                <span>{formatPrice(order.totalCents, true)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading tracker...</div>}>
      <TrackContent />
    </Suspense>
  );
}
