"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Instagram } from "lucide-react";
import { IS_STATIC_EXPORT, staticSubscribeNewsletter } from "@/lib/static-client";

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      if (IS_STATIC_EXPORT) {
        const res = staticSubscribeNewsletter(email);
        if (res.ok) {
          setStatus("done");
          setMessage("Welcome to the SYRN Atelier list.");
          setEmail("");
        } else {
          setStatus("error");
          setMessage(res.error);
        }
        return;
      }
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus("done");
        setMessage("Welcome to the SYRN Atelier list.");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.error || "Please enter a valid email.");
      }
    } catch {
      setStatus("error");
      setMessage("Connection error. Please try again.");
    }
  };

  return (
    <footer className="bg-[#302723] text-[#F8F5F0] pt-16 pb-10 border-t border-[#E8DDD2]/15">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-14 border-b border-[#F8F5F0]/15">
          {/* Brand & Newsletter Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <span className="font-editorial text-3xl tracking-[0.28em]">SYRN</span>
            </div>
            <p className="text-sm text-[#E8DDD2]/80 leading-relaxed max-w-sm">
              Sculpted lace, second-skin modal, and architectural lingerie engineered in up to 44
              sizes. Join our private list for first access to seasonal campaigns and drops.
            </p>
            <form onSubmit={handleSubscribe} className="max-w-sm">
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address
              </label>
              <div className="flex border-b border-[#F8F5F0]/40 focus-within:border-[#C49B98] transition-colors">
                <input
                  id="footer-newsletter"
                  name="email"
                  autoComplete="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent py-3 text-sm text-[#F8F5F0] placeholder-[#E8DDD2]/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  aria-label="Subscribe to newsletter"
                  className="px-3 text-[#C49B98] hover:text-[#F8F5F0] transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {message && (
                <p
                  className={`text-xs mt-2 ${
                    status === "error" ? "text-[#C49B98]" : "text-[#E8DDD2]"
                  }`}
                >
                  {message}
                </p>
              )}
            </form>
            <div className="flex items-center gap-4 pt-2 text-xs uppercase tracking-[0.18em] text-[#E8DDD2]/80">
              <a
                href="https://instagram.com/syrn"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#C49B98]"
              >
                <Instagram className="w-3.5 h-3.5" /> Instagram
              </a>
              <a
                href="https://tiktok.com/@syrn"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#C49B98]"
              >
                TikTok
              </a>
              <a
                href="https://pinterest.com/syrn"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#C49B98]"
              >
                Pinterest
              </a>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3">
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C49B98] font-medium">
                Shop
              </h3>
              <ul className="space-y-2.5 text-[#E8DDD2]/85">
                <li><Link href="/collections/all" className="hover:text-white">Shop All</Link></li>
                <li><Link href="/collections/new-arrivals" className="hover:text-white">New Arrivals</Link></li>
                <li><Link href="/collections/bestsellers" className="hover:text-white">Bestsellers</Link></li>
                <li><Link href="/collections/bras" className="hover:text-white">Bras</Link></li>
                <li><Link href="/collections/bralettes" className="hover:text-white">Bralettes</Link></li>
                <li><Link href="/collections/panties" className="hover:text-white">Panties</Link></li>
                <li><Link href="/collections/sets" className="hover:text-white">Matching Sets</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C49B98] font-medium">
                Worlds & Editions
              </h3>
              <ul className="space-y-2.5 text-[#E8DDD2]/85">
                <li><Link href="/collections/seductress" className="hover:text-white">Seductress</Link></li>
                <li><Link href="/collections/romantic" className="hover:text-white">Romantic</Link></li>
                <li><Link href="/collections/comfy" className="hover:text-white">Comfy</Link></li>
                <li><Link href="/collections/playful" className="hover:text-white">Playful</Link></li>
                <li><Link href="/collections/corsets" className="hover:text-white">Corsets & Basques</Link></li>
                <li><Link href="/collections/bodysuits" className="hover:text-white">Bodysuits</Link></li>
                <li><Link href="/collections/lounge-sleep" className="hover:text-white">Lounge & Sleep</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C49B98] font-medium">
                Client Care
              </h3>
              <ul className="space-y-2.5 text-[#E8DDD2]/85">
                <li><Link href="/pages/size-guide" className="hover:text-white">Size Guide</Link></li>
                <li><Link href="/orders/track" className="hover:text-white">Order Tracking</Link></li>
                <li><Link href="/pages/faq" className="hover:text-white">FAQs</Link></li>
                <li><Link href="/pages/contact" className="hover:text-white">Contact Us</Link></li>
                <li><Link href="/pages/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
                <li><Link href="/pages/returns" className="hover:text-white">Returns & Exchanges</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#C49B98] font-medium">
                Atelier & Legal
              </h3>
              <ul className="space-y-2.5 text-[#E8DDD2]/85">
                <li><Link href="/pages/about-us" className="hover:text-white">About SYRN</Link></li>
                <li><Link href="/wishlist" className="hover:text-white">Wishlist</Link></li>
                <li><Link href="/pages/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/pages/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Payment Methods */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DDD2]/65">
          <p>© {new Date().getFullYear()} SYRN. All rights reserved.</p>
          <div className="flex items-center gap-2 flex-wrap">
            {["VISA", "MASTERCARD", "AMEX", "APPLE PAY", "STRIPE SECURE"].map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 border border-[#E8DDD2]/25 text-[10px] tracking-[0.14em]"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
