"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export interface NavCollectionPreview {
  handle: string;
  title: string;
  imageUrl: string | null;
}

interface SiteHeaderProps {
  announcementMessages: string[];
  navCollections?: NavCollectionPreview[];
}

const PRIMARY_NAV = [
  { label: "Shop All", href: "/collections/all" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "Bestsellers", href: "/collections/bestsellers" },
  { label: "Bras", href: "/collections/bras" },
  { label: "Panties", href: "/collections/panties" },
  { label: "Lingerie", href: "/collections/lingerie", megaKey: "lingerie" },
  { label: "Corsets", href: "/collections/corsets" },
  { label: "Bodysuits", href: "/collections/bodysuits" },
  { label: "Lounge & Sleep", href: "/collections/lounge-sleep" },
  { label: "Collections", href: "/collections/seductress", megaKey: "collections" },
  { label: "About", href: "/pages/about-us" },
];

export function SiteHeader({ announcementMessages, navCollections = [] }: SiteHeaderProps) {
  const { cart, wishlistIds, setCartOpen, setSearchOpen, user } = useStore();
  const [tickerIdx, setTickerIdx] = useState(0);
  const [activeMega, setActiveMega] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (announcementMessages.length <= 1) return;
    const timer = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % announcementMessages.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [announcementMessages]);

  const aestheticCollections = navCollections.filter((c) =>
    ["seductress", "romantic", "comfy", "playful"].includes(c.handle)
  );
  const categoryVisuals = navCollections.filter((c) =>
    ["bras", "bralettes", "panties", "corsets-bodysuits", "sets", "bridal-edit"].includes(c.handle)
  );

  return (
    <header
      className="sticky top-0 z-50 w-full"
      onMouseLeave={() => setActiveMega(null)}
    >
      {/* Top Announcement Bar */}
      <div className="bg-[#302723] text-[#F8F5F0] text-[11px] tracking-[0.22em] uppercase py-2 px-4 text-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={tickerIdx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
            className="truncate"
          >
            {announcementMessages[tickerIdx] ||
              "Complimentary US shipping on orders over $75"}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Main Sticky Navigation */}
      <div className="bg-[#F8F5F0]/92 backdrop-blur-md border-b border-[#E8DDD2]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 2xl:px-8 h-16 lg:h-20 flex items-center justify-between gap-3">
          {/* Mobile & Tablet menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="xl:hidden p-2 -ml-2 text-[#302723] hover:text-[#642E3D]"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 group"
            aria-label="SYRN Home"
          >
            <span className="w-7 h-7 rounded-full border border-[#302723]/40 flex items-center justify-center font-editorial italic text-sm text-[#642E3D] group-hover:border-[#642E3D] transition-colors">
              S
            </span>
            <span className="font-editorial text-xl 2xl:text-2xl tracking-[0.22em] font-normal text-[#302723]">
              SYRN
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center justify-center gap-2.5 2xl:gap-5 flex-nowrap min-w-0"
          >
            {PRIMARY_NAV.map((item) => (
              <div
                key={item.label}
                onMouseEnter={() =>
                  setActiveMega(item.megaKey ? item.megaKey : null)
                }
                className="relative shrink-0"
              >
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-0.5 py-2 text-[10px] 2xl:text-[11px] uppercase tracking-[0.08em] 2xl:tracking-[0.13em] text-[#302723] hover:text-[#642E3D] transition-colors whitespace-nowrap"
                >
                  {item.label}
                  {item.megaKey && <ChevronDown className="w-2.5 h-2.5 opacity-60" />}
                </Link>
              </div>
            ))}
          </nav>

          {/* Right Functional Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              className="p-2 text-[#302723] hover:text-[#642E3D] transition-colors"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <Link
              href={user?.role === "ADMIN" ? "/admin" : "/account"}
              aria-label="Customer account"
              className="p-2 text-[#302723] hover:text-[#642E3D] transition-colors hidden sm:inline-flex items-center gap-1.5"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {user && (
                <span className="text-[10px] uppercase tracking-[0.15em] hidden xl:inline">
                  {user.firstName}
                </span>
              )}
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 text-[#302723] hover:text-[#642E3D] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C49B98] text-[#FFFFFF] text-[9px] font-medium flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative p-2 -mr-1 text-[#302723] hover:text-[#642E3D] transition-colors inline-flex items-center gap-1"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span
                data-testid="bag-count"
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#302723] text-[#F8F5F0] text-[10px] font-medium flex items-center justify-center"
              >
                {cart.itemCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Mega Menu Dropdown */}
      <AnimatePresence>
        {activeMega && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="hidden lg:block absolute left-0 right-0 bg-[#F8F5F0] border-b border-[#E8DDD2] shadow-xl"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              {activeMega === "collections" ? (
                <>
                  <div className="col-span-3 space-y-3 border-r border-[#E8DDD2] pr-6">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#642E3D]">
                      Curated Worlds
                    </p>
                    <ul className="space-y-2 text-sm">
                      <li>
                        <Link href="/collections/seductress" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          Seductress
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/romantic" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          Romantic
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/comfy" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          Comfy
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/playful" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          Playful
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/bridal-edit" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          Bridal Edit
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/all-nudes" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          All Nudes
                        </Link>
                      </li>
                      <li>
                        <Link href="/collections/my-first-rodeo" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">
                          My First Rodeo
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div className="col-span-9 grid grid-cols-4 gap-5">
                    {(aestheticCollections.length > 0
                      ? aestheticCollections
                      : [
                          { handle: "seductress", title: "Seductress", imageUrl: null },
                          { handle: "romantic", title: "Romantic", imageUrl: null },
                          { handle: "comfy", title: "Comfy", imageUrl: null },
                          { handle: "playful", title: "Playful", imageUrl: null },
                        ]
                    ).map((col) => (
                      <Link
                        key={col.handle}
                        href={`/collections/${col.handle}`}
                        onClick={() => setActiveMega(null)}
                        className="group block"
                      >
                        <div className="relative aspect-[3/4] bg-[#E8DDD2] overflow-hidden mb-2.5">
                          {col.imageUrl && (
                            <Image
                              src={col.imageUrl}
                              alt={col.title}
                              fill
                              sizes="240px"
                              className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                            />
                          )}
                        </div>
                        <p className="font-editorial text-lg text-[#302723] group-hover:text-[#642E3D]">
                          {col.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="col-span-3 space-y-3 border-r border-[#E8DDD2] pr-6">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#642E3D]">
                      Silhouettes & Fit
                    </p>
                    <ul className="space-y-2 text-sm">
                      <li><Link href="/collections/bras" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Bras (30A–42DDD/F)</Link></li>
                      <li><Link href="/collections/bralettes" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Bralettes & DD+ Fit</Link></li>
                      <li><Link href="/collections/panties" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Panties & Thongs</Link></li>
                      <li><Link href="/collections/sets" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Matching Sets</Link></li>
                      <li><Link href="/collections/corsets" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Corsets & Basques</Link></li>
                      <li><Link href="/collections/bodysuits" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Bodysuits</Link></li>
                      <li><Link href="/collections/accessories" onClick={() => setActiveMega(null)} className="hover:text-[#642E3D]">Accessories & Garters</Link></li>
                    </ul>
                  </div>
                  <div className="col-span-9 grid grid-cols-4 gap-5">
                    {categoryVisuals.slice(0, 4).map((col) => (
                      <Link
                        key={col.handle}
                        href={`/collections/${col.handle === "corsets-bodysuits" ? "corsets" : col.handle}`}
                        onClick={() => setActiveMega(null)}
                        className="group block"
                      >
                        <div className="relative aspect-[3/4] bg-[#E8DDD2] overflow-hidden mb-2.5">
                          {col.imageUrl && (
                            <Image
                              src={col.imageUrl}
                              alt={col.title}
                              fill
                              sizes="240px"
                              className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                            />
                          )}
                        </div>
                        <p className="font-editorial text-lg text-[#302723] group-hover:text-[#642E3D]">
                          {col.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile & Tablet Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#302723]/50 backdrop-blur-xs xl:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[85vw] max-w-sm h-full bg-[#F8F5F0] text-[#302723] p-6 flex flex-col overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-5 border-b border-[#E8DDD2]">
                <span className="font-editorial text-2xl tracking-[0.25em]">SYRN</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="py-6 flex flex-col gap-3.5">
                {PRIMARY_NAV.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="font-editorial text-2xl text-[#302723] hover:text-[#642E3D] py-1 border-b border-[#E8DDD2]/50"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto pt-6 border-t border-[#E8DDD2] space-y-3 text-xs uppercase tracking-[0.18em]">
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 py-2"
                >
                  <User className="w-4 h-4" /> My Account
                </Link>
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 py-2"
                >
                  <Heart className="w-4 h-4" /> Wishlist ({wishlistIds.length})
                </Link>
                <Link
                  href="/pages/size-guide"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 text-[#642E3D]"
                >
                  Size & Fit Guide
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
