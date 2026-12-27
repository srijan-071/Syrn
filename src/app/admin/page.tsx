"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Layers,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import {
  AdminMarketingAndCmsTab,
  AdminOrdersTab,
} from "@/components/admin/AdminOperationsTabs";
import {
  IS_STATIC_EXPORT,
  staticGetAdminOverview,
  staticLoginUser,
} from "@/lib/static-client";

interface OverviewData {
  metrics: {
    revenueCents: number;
    ordersCount: number;
    customersCount: number;
    productsCount: number;
    variantsCount: number;
    subscribersCount: number;
  };
  lowStockVariants: {
    id: string;
    sku: string;
    colorName: string;
    sizeName: string;
    inventoryQty: number;
    product: { id: string; slug: string; title: string };
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    email: string;
    totalCents: number;
    orderStatus: string;
    createdAt: string;
  }[];
  emailLogs: {
    id: string;
    toEmail: string;
    subject: string;
    template: string;
    status: string;
    createdAt: string;
  }[];
  latestMigration: {
    totalSourceProducts: number;
    importedCanonicalProducts: number;
    importedColorways: number;
    totalSourceVariants: number;
    importedVariants: number;
    totalSourceImages: number;
    importedImages: number;
    totalSourceVideos: number;
    importedVideos: number;
    missingImagesCount: number;
    missingVideosCount: number;
    missingVariantsCount: number;
    missingDescriptionsCount: number;
    failedImportsCount: number;
    createdAt: string;
  } | null;
}

export default function AdminDashboardPage() {
  const { user, refreshUser, showToast } = useStore();
  const [tab, setTab] = useState<
    "overview" | "products" | "orders" | "customers" | "cms" | "migration"
  >("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [customers, setCustomers] = useState<
    Array<{ id: string; email: string; firstName: string; lastName: string; orders: { totalCents: number }[] }>
  >([]);

  // Admin Login Form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let active = true;
    if (IS_STATIC_EXPORT) {
      staticGetAdminOverview().then((ov) => {
        if (active) setOverview(ov);
      });
      return () => {
        active = false;
      };
    }
    Promise.all([
      fetch("/api/admin/overview").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/customers").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([ovData, custData]) => {
        if (!active) return;
        if (ovData) setOverview(ovData);
        if (custData) setCustomers(custData.customers || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    if (IS_STATIC_EXPORT) {
      staticLoginUser(email, password, true);
      await refreshUser();
      return;
    }
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginErr(data.error || "Sign in failed");
    } else if (data.user?.role !== "ADMIN") {
      setLoginErr("This account does not have administrator privileges.");
    } else {
      await refreshUser();
    }
  };

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white border border-[#E8DDD2] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
              Protected Portal
            </p>
            <h1 className="font-editorial text-4xl font-light">SYRN Admin</h1>
            <p className="text-xs text-[#302723]/70">
              Sign in with an administrator account to manage products, inventory, orders, and storefront content.
            </p>
          </div>
          {loginErr && <p className="text-xs text-[#642E3D] text-center">{loginErr}</p>}
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <input
              id="admin-email"
              name="email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <input
              id="admin-password"
              name="password"
              autoComplete="current-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <button
              type="submit"
              className="w-full py-3.5 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em]"
            >
              {IS_STATIC_EXPORT ? "Enter Admin Preview" : "Enter Admin Console"}
            </button>
          </form>
          {IS_STATIC_EXPORT && (
            <button
              type="button"
              onClick={async () => {
                staticLoginUser("preview@syrnstyle.shop", "", true);
                await refreshUser();
              }}
              className="w-full py-2.5 border border-[#302723]/30 text-xs uppercase tracking-[0.18em] hover:border-[#302723]"
            >
              Open Static Read-Only Admin Preview
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-screen py-10 lg:py-14">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E8DDD2] pb-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
              Atelier Operations · syrnstyle.shop
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-light">
              Admin Command Center
            </h1>
          </div>
          <Link
            href="/"
            className="text-xs uppercase tracking-[0.18em] underline hover:text-[#642E3D]"
          >
            View Live Storefront
          </Link>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview", label: "Overview", icon: BarChart3 },
            { id: "products", label: "Products & Variants", icon: ShoppingBag },
            { id: "orders", label: "Orders & Refunds", icon: Package },
            { id: "customers", label: "Customers", icon: Users },
            { id: "cms", label: "Coupons, Banners & SEO", icon: Layers },
            { id: "migration", label: "Migration Report", icon: Database },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.16em] border transition-colors ${
                  tab === t.id
                    ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                    : "bg-white border-[#E8DDD2] hover:border-[#302723]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: "Net Revenue", val: formatPrice(overview.metrics.revenueCents, true) },
                { label: "Orders", val: overview.metrics.ordersCount },
                { label: "Customers", val: overview.metrics.customersCount },
                { label: "Canonical Products", val: overview.metrics.productsCount },
                { label: "Total SKUs/Variants", val: overview.metrics.variantsCount },
                { label: "Subscribers", val: overview.metrics.subscribersCount },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E8DDD2] p-5">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#642E3D]">
                    {kpi.label}
                  </p>
                  <p className="font-editorial text-3xl mt-1">{kpi.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#642E3D]">
                  <AlertTriangle className="w-4 h-4" />
                  <h2 className="font-editorial text-2xl text-[#302723]">
                    Low Stock Variants (&le; 5 units)
                  </h2>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#E8DDD2] text-xs">
                  {overview.lowStockVariants.map((v) => (
                    <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">{v.product.title}</p>
                        <p className="text-[#302723]/60">
                          {v.colorName} / {v.sizeName} · {v.sku}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 bg-[#E8DDD2] text-[#642E3D] font-medium">
                        {v.inventoryQty} left
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">Transactional Email Audit Log</h2>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#E8DDD2] text-xs">
                  {overview.emailLogs.length === 0 ? (
                    <p className="text-[#302723]/60 py-6">No transactional emails logged yet.</p>
                  ) : (
                    overview.emailLogs.map((log) => (
                      <div key={log.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{log.subject}</p>
                          <p className="text-[#302723]/60 truncate">{log.toEmail}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-[#E8DDD2] text-[10px] uppercase">
                          {log.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {IS_STATIC_EXPORT && (
          <div className="bg-[#E8DDD2]/70 border border-[#C49B98] px-5 py-3.5 text-xs text-[#302723]">
            <strong>GitHub Pages Static Mode:</strong> Metrics, low-stock alerts, migration audit counts, and local browser orders are shown from the exported catalog snapshot. Server mutations (PostgreSQL writes/uploads) require a live Node.js host.
          </div>
        )}

        {tab === "products" && (
          IS_STATIC_EXPORT ? (
            <div className="bg-white border border-[#E8DDD2] p-8 text-sm space-y-2">
              <p className="font-editorial text-2xl">Catalog Snapshot Active ({overview?.metrics.productsCount ?? 161} Products / {overview?.metrics.variantsCount ?? 8437} Variants)</p>
              <p className="text-[#302723]/75">Direct product mutations require a connected PostgreSQL database host (see DEPLOYMENT.md).</p>
            </div>
          ) : (
            <AdminProductsTab showToast={showToast} />
          )
        )}
        {tab === "orders" && (
          IS_STATIC_EXPORT ? (
            <div className="bg-white border border-[#E8DDD2] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Local Browser Orders ({overview?.recentOrders.length ?? 0})</h2>
              {overview && overview.recentOrders.length > 0 ? (
                <div className="divide-y divide-[#E8DDD2] text-xs">
                  {overview.recentOrders.map((o) => (
                    <div key={o.id} className="py-3 flex justify-between">
                      <span><strong>{o.orderNumber}</strong> · {o.email}</span>
                      <span>{formatPrice(o.totalCents, true)} ({o.orderStatus})</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#302723]/70">No sandbox orders placed in this browser yet.</p>
              )}
            </div>
          ) : (
            <AdminOrdersTab showToast={showToast} />
          )
        )}
        {tab === "cms" && (
          IS_STATIC_EXPORT ? (
            <div className="bg-white border border-[#E8DDD2] p-8 text-sm space-y-2">
              <p className="font-editorial text-2xl">CMS Preview Mode</p>
              <p className="text-[#302723]/75">Coupons active in browser checkout: <code>WELCOME15</code> (15% off $50+) and <code>ATELIER20</code> ($20 off $125+).</p>
            </div>
          ) : (
            <AdminMarketingAndCmsTab showToast={showToast} />
          )
        )}

        {tab === "customers" && (
          <div className="bg-white border border-[#E8DDD2] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#E8DDD2]/55 uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Orders</th>
                  <th className="p-3.5">Total Spend</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-[#302723]/60">
                      No registered customer accounts yet.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => {
                    const spend = c.orders.reduce((s, o) => s + o.totalCents, 0);
                    return (
                      <tr key={c.id} className="border-t border-[#E8DDD2]">
                        <td className="p-3.5 font-medium">
                          {c.firstName} {c.lastName}
                        </td>
                        <td className="p-3.5">{c.email}</td>
                        <td className="p-3.5">{c.orders.length}</td>
                        <td className="p-3.5">{formatPrice(spend, true)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "migration" && overview?.latestMigration && (
          <div className="bg-white border border-[#E8DDD2] p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="w-6 h-6" />
              <h2 className="font-editorial text-3xl text-[#302723]">
                Catalog Migration Reconciliation Report
              </h2>
            </div>
            <div className="overflow-x-auto border border-[#E8DDD2]">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#E8DDD2]/60 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5">Metric</th>
                    <th className="p-3.5">Source (syrn.com)</th>
                    <th className="p-3.5">Imported (PostgreSQL)</th>
                    <th className="p-3.5">Missing / Failed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DDD2]">
                  <tr>
                    <td className="p-3.5 font-medium">Product Listings / Colorways</td>
                    <td className="p-3.5">{overview.latestMigration.totalSourceProducts}</td>
                    <td className="p-3.5">
                      {overview.latestMigration.importedColorways} colorways (
                      {overview.latestMigration.importedCanonicalProducts} canonical styles)
                    </td>
                    <td className="p-3.5">{overview.latestMigration.failedImportsCount}</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium">Product Variants (SKUs)</td>
                    <td className="p-3.5">{overview.latestMigration.totalSourceVariants}</td>
                    <td className="p-3.5">{overview.latestMigration.importedVariants}</td>
                    <td className="p-3.5">{overview.latestMigration.missingVariantsCount}</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium">Product Images</td>
                    <td className="p-3.5">{overview.latestMigration.totalSourceImages}</td>
                    <td className="p-3.5">{overview.latestMigration.importedImages}</td>
                    <td className="p-3.5">{overview.latestMigration.missingImagesCount}</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium">Product Videos</td>
                    <td className="p-3.5">{overview.latestMigration.totalSourceVideos}</td>
                    <td className="p-3.5">{overview.latestMigration.importedVideos}</td>
                    <td className="p-3.5">{overview.latestMigration.missingVideosCount}</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium">Missing Descriptions</td>
                    <td className="p-3.5">0</td>
                    <td className="p-3.5">{overview.latestMigration.missingDescriptionsCount}</td>
                    <td className="p-3.5">0</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
