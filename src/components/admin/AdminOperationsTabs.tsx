"use client";

import React, { useCallback, useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";

export function AdminOrdersTab({ showToast }: { showToast: (m: string) => void }) {
  const [orders, setOrders] = useState<Array<{
    id: string;
    orderNumber: string;
    email: string;
    totalCents: number;
    refundedCents: number;
    orderStatus: string;
    paymentStatus: string;
    trackingNumber: string | null;
    trackingCarrier: string | null;
    createdAt: string;
  }>>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/orders");
    if (res.ok) setOrders((await res.json()).orders || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/orders")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setOrders(d.orders || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateOrder = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      showToast("Order updated");
      await load();
    } else {
      const d = await res.json();
      showToast(d.error || "Failed");
    }
  };

  return (
    <div className="bg-white border border-[#E8DDD2] overflow-x-auto">
      <table className="w-full text-xs text-left">
        <thead className="bg-[#E8DDD2]/55 uppercase tracking-wider">
          <tr>
            <th className="p-3.5">Order</th>
            <th className="p-3.5">Customer</th>
            <th className="p-3.5">Total</th>
            <th className="p-3.5">Status</th>
            <th className="p-3.5">Tracking #</th>
            <th className="p-3.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-8 text-center text-[#302723]/60">
                No orders yet. Place a test order in Checkout to see live order workflows here.
              </td>
            </tr>
          ) : (
            orders.map((o) => (
              <tr key={o.id} className="border-t border-[#E8DDD2]">
                <td className="p-3.5">
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-[10px] text-[#302723]/55">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </p>
                </td>
                <td className="p-3.5">{o.email}</td>
                <td className="p-3.5">
                  {formatPrice(o.totalCents, true)}
                  {o.refundedCents > 0 && (
                    <span className="block text-[10px] text-[#642E3D]">
                      Refunded: {formatPrice(o.refundedCents, true)}
                    </span>
                  )}
                </td>
                <td className="p-3.5">
                  <select
                    value={o.orderStatus}
                    onChange={(e) => void updateOrder(o.id, { orderStatus: e.target.value })}
                    className="border border-[#E8DDD2] px-2 py-1 bg-[#F8F5F0]"
                  >
                    {["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      )
                    )}
                  </select>
                </td>
                <td className="p-3.5">
                  <input
                    defaultValue={o.trackingNumber || ""}
                    placeholder="Add tracking #"
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val && val !== o.trackingNumber) {
                        void updateOrder(o.id, {
                          trackingNumber: val,
                          trackingCarrier: "UPS",
                          orderStatus: "SHIPPED",
                        });
                      }
                    }}
                    className="border border-[#E8DDD2] px-2 py-1 w-32"
                  />
                </td>
                <td className="p-3.5">
                  {o.paymentStatus !== "REFUNDED" && (
                    <button
                      type="button"
                      onClick={() => void updateOrder(o.id, { refundCents: o.totalCents - o.refundedCents })}
                      className="text-[#642E3D] underline"
                    >
                      Issue Refund
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AdminMarketingAndCmsTab({ showToast }: { showToast: (m: string) => void }) {
  const [coupons, setCoupons] = useState<Array<{ id: string; code: string; discountType: string; discountValue: number; isActive: boolean; usedCount: number }>>([]);
  const [banners, setBanners] = useState<Array<{ id: string; slot: string; title: string; desktopImgUrl: string; ctaHref: string | null; isActive: boolean }>>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: string; email: string; source: string; createdAt: string }>>([]);
  const [settings, setSettings] = useState<{
    announcementMessages: string[];
    freeShippingCents: number;
    defaultSeoTitle: string;
    defaultSeoDescription: string;
    standardShippingCents: number;
    expressShippingCents: number;
    taxRateBps: number;
    contactEmail: string;
    brandName: string;
    domain: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [val, setVal] = useState("15");

  const [bSlot, setBSlot] = useState("HERO");
  const [bTitle, setBTitle] = useState("");
  const [bImg, setBImg] = useState("");
  const [bHref, setBHref] = useState("/collections/new-arrivals");

  const loadAll = useCallback(async () => {
    const [cRes, bRes, cmsRes] = await Promise.all([
      fetch("/api/admin/coupons"),
      fetch("/api/admin/banners"),
      fetch("/api/admin/content"),
    ]);
    if (cRes.ok) setCoupons((await cRes.json()).coupons || []);
    if (bRes.ok) setBanners((await bRes.json()).banners || []);
    if (cmsRes.ok) {
      const d = await cmsRes.json();
      setSettings(d.settings);
      setSubscribers(d.subscribers || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/coupons").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/banners").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/content").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cData, bData, cmsData]) => {
        if (!active) return;
        if (cData) setCoupons(cData.coupons || []);
        if (bData) setBanners(bData.banners || []);
        if (cmsData) {
          setSettings(cmsData.settings);
          setSubscribers(cmsData.subscribers || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        discountType: "PERCENTAGE",
        discountValue: Number(val),
        isActive: true,
      }),
    });
    if (res.ok) {
      setCode("");
      showToast("Coupon created");
      await loadAll();
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slot: bSlot,
        title: bTitle,
        desktopImgUrl: bImg,
        ctaHref: bHref,
        isActive: true,
      }),
    });
    if (res.ok) {
      setBTitle("");
      setBImg("");
      showToast("Banner added");
      await loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "settings", data: settings }),
    });
    if (res.ok) showToast("SEO & site settings saved");
  };

  return (
    <div className="space-y-10">
      {/* Coupons */}
      <section className="bg-white border border-[#E8DDD2] p-6 space-y-4">
        <h3 className="font-editorial text-2xl">Coupons & Promotions</h3>
        <form onSubmit={handleCreateCoupon} className="flex flex-wrap gap-3">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (e.g. SYRN20)"
            className="px-3.5 py-2 text-sm border border-[#E8DDD2] uppercase"
          />
          <input
            type="number"
            required
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="% Off"
            className="w-24 px-3.5 py-2 text-sm border border-[#E8DDD2]"
          />
          <button type="submit" className="px-5 py-2 bg-[#302723] text-white text-xs uppercase tracking-wider">
            Create Coupon
          </button>
        </form>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {coupons.map((c) => (
            <div key={c.id} className="p-3.5 bg-[#F8F5F0] border border-[#E8DDD2] flex justify-between items-center text-xs">
              <div>
                <p className="font-medium">{c.code}</p>
                <p className="text-[#302723]/65">
                  {c.discountType === "PERCENTAGE" ? `${c.discountValue}% off` : formatPrice(c.discountValue)} · Used {c.usedCount}×
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/admin/coupons", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                  });
                  await loadAll();
                }}
                className="underline text-[#642E3D]"
              >
                {c.isActive ? "Active" : "Paused"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Banners */}
      <section className="bg-white border border-[#E8DDD2] p-6 space-y-4">
        <h3 className="font-editorial text-2xl">Homepage & Campaign Banners</h3>
        <form onSubmit={handleCreateBanner} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <select value={bSlot} onChange={(e) => setBSlot(e.target.value)} className="px-3 py-2 text-xs border border-[#E8DDD2]">
            <option value="HERO">HERO</option>
            <option value="EDITORIAL_CAMPAIGN">EDITORIAL_CAMPAIGN</option>
            <option value="BRAND_STORY">BRAND_STORY</option>
            <option value="SOCIAL_GALLERY">SOCIAL_GALLERY</option>
          </select>
          <input required value={bTitle} onChange={(e) => setBTitle(e.target.value)} placeholder="Headline" className="px-3 py-2 text-xs border border-[#E8DDD2]" />
          <input required value={bImg} onChange={(e) => setBImg(e.target.value)} placeholder="Image URL" className="px-3 py-2 text-xs border border-[#E8DDD2]" />
          <input value={bHref} onChange={(e) => setBHref(e.target.value)} placeholder="Link href" className="px-3 py-2 text-xs border border-[#E8DDD2]" />
          <button type="submit" className="bg-[#302723] text-white text-xs uppercase tracking-wider">Add Banner</button>
        </form>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {banners.map((b) => (
            <div key={b.id} className="p-3 bg-[#F8F5F0] border border-[#E8DDD2] flex justify-between items-center text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#642E3D] mr-2">[{b.slot}]</span>
                <span className="font-medium">{b.title}</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/banners?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
                  await loadAll();
                }}
                className="text-[#642E3D] underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SEO & Settings */}
      {settings && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-[#E8DDD2] p-6 space-y-4">
          <h3 className="font-editorial text-2xl">Storefront SEO & Shipping Settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              value={settings.defaultSeoTitle}
              onChange={(e) => setSettings({ ...settings, defaultSeoTitle: e.target.value })}
              placeholder="Default SEO Title"
              className="px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
            />
            <input
              type="number"
              value={Math.round(settings.freeShippingCents / 100)}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingCents: Number(e.target.value) * 100 })
              }
              placeholder="Free Shipping Threshold ($)"
              className="px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
            />
          </div>
          <textarea
            rows={2}
            value={settings.defaultSeoDescription}
            onChange={(e) => setSettings({ ...settings, defaultSeoDescription: e.target.value })}
            placeholder="Default Meta Description"
            className="w-full px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
          />
          <button type="submit" className="px-6 py-2.5 bg-[#302723] text-white text-xs uppercase tracking-[0.2em]">
            Save SEO & Shipping Settings
          </button>
        </form>
      )}

      {/* Subscribers */}
      <section className="bg-white border border-[#E8DDD2] p-6 space-y-3">
        <h3 className="font-editorial text-2xl">Newsletter Subscribers ({subscribers.length})</h3>
        <div className="max-h-48 overflow-y-auto text-xs space-y-1.5">
          {subscribers.map((s) => (
            <div key={s.id} className="flex justify-between border-b border-[#E8DDD2]/60 py-1.5">
              <span>{s.email}</span>
              <span className="text-[#302723]/55">{s.source}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
