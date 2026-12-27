"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";
import { ProductCardData } from "@/components/catalog/ProductCard";
import { IS_STATIC_EXPORT, staticSearchClient } from "@/lib/static-client";

interface SearchResult {
  products: ProductCardData[];
  collections: { id: string; handle: string; title: string }[];
  popularSearches: string[];
}

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult>({
    products: [],
    collections: [],
    popularSearches: [
      "Plunge Bra",
      "Lace Bodysuit",
      "Corset",
      "Seductress Set",
      "Thong",
      "Bralette",
    ],
  });

  useEffect(() => {
    if (!searchOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (IS_STATIC_EXPORT) {
          setResult(await staticSearchClient(query, 8));
        } else {
          const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=8`);
          if (res.ok) {
            setResult(await res.json());
          }
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-[#302723]/50 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F8F5F0] text-[#302723] border-b border-[#E8DDD2] shadow-2xl max-h-[88vh] overflow-y-auto"
          >
            <div className="max-w-5xl mx-auto px-6 py-8">
              <div className="flex items-center gap-4 border-b border-[#302723] pb-3">
                <Search className="w-5 h-5 text-[#642E3D]" />
                <input
                  autoFocus
                  id="global-search-input"
                  name="q"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by product name, silhouette, shade, or SKU (e.g. SY-SB-10012)..."
                  className="w-full bg-transparent font-editorial text-2xl placeholder-[#302723]/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-2 hover:text-[#642E3D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Popular Searches & Category Suggestions */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#302723]/60 mr-2">
                  Popular:
                </span>
                {result.popularSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 text-xs bg-[#E8DDD2]/60 hover:bg-[#302723] hover:text-[#F8F5F0] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {result.collections.length > 0 && (
                <div className="mt-6">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#642E3D] mb-2.5">
                    Collections
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.collections.map((c) => (
                      <Link
                        key={c.id}
                        href={`/collections/${c.handle}`}
                        onClick={() => setSearchOpen(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E8DDD2] bg-white text-xs uppercase tracking-[0.16em] hover:border-[#642E3D]"
                      >
                        {c.title} <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Results */}
              <div className="mt-7">
                {loading ? (
                  <p className="text-sm text-[#302723]/60 py-6">Searching the SYRN archive...</p>
                ) : query.trim() && result.products.length === 0 ? (
                  <div className="py-10 text-center border border-[#E8DDD2] bg-white/60">
                    <p className="font-editorial text-2xl mb-2">
                      No pieces matched &ldquo;{query}&rdquo;
                    </p>
                    <p className="text-sm text-[#302723]/65 mb-4">
                      Try searching for Plunge Bra, Lace Bodysuit, Corset, or explore our collections.
                    </p>
                    <Link
                      href="/collections/all"
                      onClick={() => setSearchOpen(false)}
                      className="inline-block px-6 py-2.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                    >
                      Explore Full Catalog
                    </Link>
                  </div>
                ) : result.products.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#642E3D]">
                        Matching Pieces
                      </p>
                      <Link
                        href={`/search?q=${encodeURIComponent(query)}`}
                        onClick={() => setSearchOpen(false)}
                        className="text-xs uppercase tracking-[0.16em] underline hover:text-[#642E3D]"
                      >
                        View all results
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                      {result.products.map((p) => {
                        const img = p.media.find((m) => m.mediaType === "IMAGE");
                        const imgUrl = getOptimizedImageUrl(
                          img?.url,
                          img?.cloudinaryUrl,
                          img?.cloudinaryPublicId,
                          480
                        );
                        return (
                          <Link
                            key={p.id}
                            href={`/products/${p.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="group block"
                          >
                            <div className="relative aspect-[2/3] bg-[#E8DDD2]/60 overflow-hidden mb-2">
                              {imgUrl && (
                                <Image
                                  src={imgUrl}
                                  alt={p.title}
                                  fill
                                  sizes="200px"
                                  className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                                />
                              )}
                            </div>
                            <p className="font-editorial text-base leading-snug line-clamp-1 group-hover:text-[#642E3D]">
                              {p.title}
                            </p>
                            <p className="text-xs text-[#302723]/75">
                              {formatPrice(p.basePriceCents)}
                            </p>
                          </Link>
                        );
                      })}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
