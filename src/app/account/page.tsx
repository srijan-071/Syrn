"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Shield,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import {
  IS_STATIC_EXPORT,
  staticAddAddress,
  staticDeleteAddress,
  staticGetAddresses,
  staticGetOrders,
  staticLoginUser,
  staticLogoutUser,
  staticRegisterUser,
  staticUpdateUserProfile,
} from "@/lib/static-client";

interface AddressItem {
  id: string;
  label: string | null;
  firstName: string;
  lastName: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  totalCents: number;
  trackingNumber: string | null;
  trackingCarrier: string | null;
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

function AccountContent() {
  const { user, refreshUser, refreshCart, showToast } = useStore();
  const searchParams = useSearchParams();
  const resetToken = searchParams.get("resetToken");

  const [authTab, setAuthTab] = useState<"login" | "register" | "forgot">(
    resetToken ? "login" : "login"
  );
  const [accountTab, setAccountTab] = useState<"profile" | "orders" | "addresses">("profile");

  // Auth form fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Account data
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [profFirst, setProfFirst] = useState<string | null>(null);
  const [profLast, setProfLast] = useState<string | null>(null);
  const [profPhone, setProfPhone] = useState<string | null>(null);

  // New Address form
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrZip, setAddrZip] = useState("");

  const loadAccountData = useCallback(async () => {
    if (IS_STATIC_EXPORT) {
      setOrders(staticGetOrders());
      setAddresses(staticGetAddresses());
      return;
    }
    const [ordRes, addrRes] = await Promise.all([
      fetch("/api/account/orders"),
      fetch("/api/account/addresses"),
    ]);
    if (ordRes.ok) {
      const d = await ordRes.json();
      setOrders(d.orders || []);
    }
    if (addrRes.ok) {
      const d = await addrRes.json();
      setAddresses(d.addresses || []);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    if (IS_STATIC_EXPORT) {
      Promise.resolve().then(() => {
        if (!active) return;
        setOrders(staticGetOrders());
        setAddresses(staticGetAddresses());
      });
      return () => {
        active = false;
      };
    }
    Promise.all([
      fetch("/api/account/orders").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([ordData, addrData]) => {
        if (!active) return;
        if (ordData) setOrders(ordData.orders || []);
        if (addrData) setAddresses(addrData.addresses || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const resolvedFirst = profFirst ?? user?.firstName ?? "";
  const resolvedLast = profLast ?? user?.lastName ?? "";
  const resolvedPhone = profPhone ?? user?.phone ?? "";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    try {
      if (IS_STATIC_EXPORT) {
        const res = staticLoginUser(email, password);
        if (!res.ok) setAuthMsg(res.error);
        else {
          await refreshUser();
          showToast("Welcome back");
        }
        return;
      }
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) setAuthMsg(data.error || "Sign in failed");
      else {
        await refreshUser();
        await refreshCart();
        showToast("Welcome back");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    try {
      if (IS_STATIC_EXPORT) {
        const res = staticRegisterUser({ email, password, firstName, lastName, phone });
        if (!res.ok) setAuthMsg(res.error);
        else {
          await refreshUser();
          showToast("Account created in this browser");
        }
        return;
      }
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, firstName, lastName, phone }),
      });
      const data = await res.json();
      if (!res.ok) setAuthMsg(data.error || "Registration failed");
      else {
        await refreshUser();
        await refreshCart();
        showToast("Account created");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_STATIC_EXPORT) {
      setAuthMsg("Password reset emails require a live server; in static GitHub Pages mode please create a fresh browser session under Register.");
      return;
    }
    setAuthBusy(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setAuthMsg(data.message || data.error);
    setAuthBusy(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: resetToken, password: newPassword }),
    });
    const data = await res.json();
    setAuthBusy(false);
    if (res.ok) {
      setAuthMsg("Password updated. Please sign in with your new password.");
    } else {
      setAuthMsg(data.error || "Reset failed");
    }
  };

  const handleLogout = async () => {
    if (IS_STATIC_EXPORT) {
      staticLogoutUser();
      await refreshUser();
      showToast("Signed out");
      return;
    }
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    showToast("Signed out");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_STATIC_EXPORT) {
      staticUpdateUserProfile({ firstName: resolvedFirst, lastName: resolvedLast, phone: resolvedPhone });
      await refreshUser();
      showToast("Profile updated");
      return;
    }
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: resolvedFirst, lastName: resolvedLast, phone: resolvedPhone }),
    });
    if (res.ok) {
      await refreshUser();
      showToast("Profile updated");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (IS_STATIC_EXPORT) {
      setAddresses(
        staticAddAddress({
          label: addrLabel,
          firstName: resolvedFirst || user.firstName,
          lastName: resolvedLast || user.lastName,
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postalCode: addrZip,
        })
      );
      setAddrLine1("");
      setAddrCity("");
      setAddrState("");
      setAddrZip("");
      showToast("Address saved");
      return;
    }
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        firstName: resolvedFirst || user.firstName,
        lastName: resolvedLast || user.lastName,
        line1: addrLine1,
        city: addrCity,
        state: addrState,
        postalCode: addrZip,
        country: "US",
        isDefault: addresses.length === 0,
      }),
    });
    if (res.ok) {
      setAddrLine1("");
      setAddrCity("");
      setAddrState("");
      setAddrZip("");
      await loadAccountData();
      showToast("Address saved");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (IS_STATIC_EXPORT) {
      setAddresses(staticDeleteAddress(id));
      return;
    }
    await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadAccountData();
  };

  if (resetToken && !user) {
    return (
      <div className="bg-[#F8F5F0] py-16 px-6 min-h-[75vh]">
        <div className="max-w-md mx-auto bg-white border border-[#E8DDD2] p-8 space-y-5">
          <h1 className="font-editorial text-3xl">Reset Password</h1>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Update Password
            </button>
          </form>
          {authMsg && <p className="text-xs text-[#642E3D]">{authMsg}</p>}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#F8F5F0] text-[#302723] py-16 px-6 min-h-[75vh]">
        <div className="max-w-md mx-auto bg-white border border-[#E8DDD2] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
              SYRN Private Client
            </p>
            <h1 className="font-editorial text-4xl font-light">
              {authTab === "login"
                ? "Sign In"
                : authTab === "register"
                ? "Create Account"
                : "Recover Password"}
            </h1>
          </div>

          <div className="grid grid-cols-2 border-b border-[#E8DDD2] text-xs uppercase tracking-[0.18em]">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setAuthMsg(null);
              }}
              className={`py-3 border-b-2 ${
                authTab === "login" ? "border-[#642E3D] font-medium" : "border-transparent text-[#302723]/55"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setAuthMsg(null);
              }}
              className={`py-3 border-b-2 ${
                authTab === "register" ? "border-[#642E3D] font-medium" : "border-transparent text-[#302723]/55"
              }`}
            >
              Register
            </button>
          </div>

          {authMsg && (
            <div className="p-3 bg-[#E8DDD2]/60 text-xs text-[#642E3D]">{authMsg}</div>
          )}

          {authTab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
              >
                {authBusy ? "Signing in..." : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => setAuthTab("forgot")}
                className="block mx-auto text-xs underline text-[#302723]/70 hover:text-[#642E3D]"
              >
                Forgot password?
              </button>
            </form>
          )}

          {authTab === "register" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 8 characters)"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
              >
                {authBusy ? "Creating..." : "Create Account"}
              </button>
            </form>
          )}

          {authTab === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-[#302723]/75">
                Enter your email address to receive a password reset link.
              </p>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.22em]"
              >
                Send Reset Link
              </button>
              <button
                type="button"
                onClick={() => setAuthTab("login")}
                className="block mx-auto text-xs underline"
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-[#E8DDD2]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
              Welcome back, {user.firstName}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-light mt-1">
              My Account
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.18em]"
              >
                <Shield className="w-3.5 h-3.5" /> Admin Dashboard
              </Link>
            )}
            <Link
              href="/wishlist"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8DDD2] bg-white text-xs uppercase tracking-[0.18em]"
            >
              <Heart className="w-3.5 h-3.5" /> Wishlist
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#302723] text-xs uppercase tracking-[0.18em] hover:bg-[#302723] hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3 space-y-2">
            {[
              { id: "profile", label: "Profile Details", icon: UserIcon },
              { id: "orders", label: `Order History (${orders.length})`, icon: Package },
              { id: "addresses", label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAccountTab(item.id as typeof accountTab)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.16em] border text-left transition-colors ${
                    accountTab === item.id
                      ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                      : "bg-white border-[#E8DDD2] hover:border-[#302723]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </aside>

          <div className="lg:col-span-9">
            {accountTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-[#E8DDD2] p-6 sm:p-8 space-y-5 max-w-xl"
              >
                <h2 className="font-editorial text-2xl">Profile Information</h2>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={resolvedFirst}
                    onChange={(e) => setProfFirst(e.target.value)}
                    placeholder="First name"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                  <input
                    type="text"
                    required
                    value={resolvedLast}
                    onChange={(e) => setProfLast(e.target.value)}
                    placeholder="Last name"
                    className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                  />
                </div>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#E8DDD2]/40 text-[#302723]/65"
                />
                <input
                  type="tel"
                  value={resolvedPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  placeholder="Phone number"
                  className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <button
                  type="submit"
                  className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                >
                  Save Profile
                </button>
              </form>
            )}

            {accountTab === "orders" && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-white border border-[#E8DDD2] p-8 text-center space-y-3">
                    <p className="font-editorial text-2xl">No orders placed yet</p>
                    <Link
                      href="/collections/all"
                      className="inline-block px-6 py-2.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                    >
                      Explore Catalog
                    </Link>
                  </div>
                ) : (
                  orders.map((ord) => (
                    <div key={ord.id} className="bg-white border border-[#E8DDD2] p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8DDD2]">
                        <div>
                          <p className="font-medium text-sm">{ord.orderNumber}</p>
                          <p className="text-xs text-[#302723]/60">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 bg-[#E8DDD2] text-[10px] uppercase tracking-wider">
                            {ord.orderStatus}
                          </span>
                          <span className="font-medium text-sm">
                            {formatPrice(ord.totalCents, true)}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1 text-xs">
                        {ord.items.map((it) => (
                          <p key={it.id}>
                            {it.title} ({it.colorName} / {it.sizeName}) × {it.quantity} —{" "}
                            {formatPrice(it.totalCents, true)}
                          </p>
                        ))}
                      </div>
                      {ord.trackingNumber && (
                        <p className="text-xs text-[#642E3D]">
                          Tracking ({ord.trackingCarrier || "Courier"}): {ord.trackingNumber}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {accountTab === "addresses" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className="bg-white border border-[#E8DDD2] p-5 flex justify-between items-start"
                    >
                      <div className="text-sm space-y-1">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#642E3D]">
                          {a.label || "Saved Address"} {a.isDefault ? "· Default" : ""}
                        </p>
                        <p className="font-medium">
                          {a.firstName} {a.lastName}
                        </p>
                        <p className="text-xs text-[#302723]/75">{a.line1}</p>
                        <p className="text-xs text-[#302723]/75">
                          {a.city}, {a.state} {a.postalCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAddress(a.id)}
                        aria-label="Delete address"
                        className="text-[#302723]/45 hover:text-[#642E3D]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddAddress}
                  className="bg-white border border-[#E8DDD2] p-6 space-y-4 max-w-xl"
                >
                  <h3 className="font-editorial text-2xl">Add New Address</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (Home, Office)"
                      className="px-4 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                    />
                    <input
                      type="text"
                      required
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      placeholder="Street address"
                      className="px-4 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="City"
                      className="px-4 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                    />
                    <input
                      type="text"
                      required
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      placeholder="State"
                      className="px-4 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                    />
                    <input
                      type="text"
                      required
                      value={addrZip}
                      onChange={(e) => setAddrZip(e.target.value)}
                      placeholder="ZIP"
                      className="px-4 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
