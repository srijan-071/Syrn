"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { ProductCard, ProductCardData } from "./ProductCard";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";
import { IS_STATIC_EXPORT, staticFilterCollectionClient } from "@/lib/static-client";
import type { SortOption } from "@/lib/catalog-constants";

interface FacetColor {
  name: string;
  hex: string | null;
}

interface CollectionExplorerProps {
  collection: {
    handle: string;
    title: string;
    description: string;
    bannerUrl: string | null;
  };
  products: ProductCardData[];
  totalCount: number;
  page: number;
  totalPages: number;
  facets: {
    colors: FacetColor[];
    sizes: string[];
    categories: string[];
    materials: string[];
    priceRange: { minCents: number; maxCents: number };
  };
}

const PRICE_BUCKETS = [
  { label: "Under $40", min: "", max: "40" },
  { label: "$40 – $75", min: "40", max: "75" },
  { label: "$75 – $100", min: "75", max: "100" },
  { label: "$100+", min: "100", max: "" },
];

interface FilterPanelProps {
  hasActiveFilters: boolean;
  clearAllFilters: () => void;
  inStockOnly: boolean;
  updateParams: (mutate: (params: URLSearchParams) => void) => void;
  facets: CollectionExplorerProps["facets"];
  selectedCats: string[];
  toggleMulti: (key: string, value: string) => void;
  minPrice: string;
  maxPrice: string;
  selectedSizes: string[];
  selectedColors: string[];
  selectedMaterials: string[];
}

function FilterPanel({
  hasActiveFilters,
  clearAllFilters,
  inStockOnly,
  updateParams,
  facets,
  selectedCats,
  toggleMulti,
  minPrice,
  maxPrice,
  selectedSizes,
  selectedColors,
  selectedMaterials,
}: FilterPanelProps) {
  return (
    <div className="space-y-7 text-sm">
      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs uppercase tracking-[0.18em] text-[#642E3D] underline"
        >
          Clear All Filters
        </button>
      )}

      {/* Availability */}
      <div className="pb-5 border-b border-[#E8DDD2]">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) =>
              updateParams((p) => {
                if (e.target.checked) p.set("inStock", "true");
                else p.delete("inStock");
              })
            }
            className="accent-[#642E3D] w-4 h-4"
          />
          <span className="text-xs uppercase tracking-[0.16em]">In Stock Only</span>
        </label>
      </div>

      {/* Category */}
      {facets.categories.length > 1 && (
        <div className="pb-5 border-b border-[#E8DDD2]">
          <h3 className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#642E3D] mb-3">
            Category
          </h3>
          <div className="space-y-2">
            {facets.categories.map((cat) => (
              <label key={cat} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCats.includes(cat)}
                  onChange={() => toggleMulti("cat", cat)}
                  className="accent-[#642E3D] w-3.5 h-3.5"
                />
                <span className="capitalize text-xs">{cat.replace("-", " & ")}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Price */}
      <div className="pb-5 border-b border-[#E8DDD2]">
        <h3 className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#642E3D] mb-3">
          Price Range
        </h3>
        <div className="space-y-2">
          {PRICE_BUCKETS.map((b) => {
            const active = minPrice === b.min && maxPrice === b.max;
            return (
              <button
                key={b.label}
                type="button"
                onClick={() =>
                  updateParams((p) => {
                    if (active) {
                      p.delete("minPrice");
                      p.delete("maxPrice");
                    } else {
                      if (b.min) p.set("minPrice", b.min);
                      else p.delete("minPrice");
                      if (b.max) p.set("maxPrice", b.max);
                      else p.delete("maxPrice");
                    }
                  })
                }
                className={`block w-full text-left text-xs py-1 transition-colors ${
                  active ? "font-semibold text-[#642E3D]" : "text-[#302723]/80 hover:text-[#302723]"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-[#302723]/55 mt-2">
          Catalog range: {formatPrice(facets.priceRange.minCents)} –{" "}
          {formatPrice(facets.priceRange.maxCents)}
        </p>
      </div>

      {/* Size */}
      {facets.sizes.length > 0 && (
        <div className="pb-5 border-b border-[#E8DDD2]">
          <h3 className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#642E3D] mb-3">
            Size ({facets.sizes.length})
          </h3>
          <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
            {facets.sizes.map((sz) => {
              const active = selectedSizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleMulti("size", sz)}
                  className={`px-2.5 py-1 text-[11px] border transition-colors ${
                    active
                      ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                      : "bg-white border-[#E8DDD2] hover:border-[#302723]"
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Color */}
      {facets.colors.length > 0 && (
        <div className="pb-5 border-b border-[#E8DDD2]">
          <h3 className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#642E3D] mb-3">
            Color Shade
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {facets.colors.map((c) => {
              const active = selectedColors.includes(c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => toggleMulti("color", c.name)}
                  className={`flex items-center gap-2.5 w-full text-left text-xs py-1 ${
                    active ? "font-semibold text-[#642E3D]" : "text-[#302723]/80"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#302723]/25 shrink-0"
                    style={{ backgroundColor: c.hex || "#E8DDD2" }}
                  />
                  <span className="truncate">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Material */}
      {facets.materials.length > 0 && (
        <div className="pb-4">
          <h3 className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#642E3D] mb-3">
            Material & Fabric
          </h3>
          <div className="space-y-2">
            {facets.materials.map((mat) => (
              <label key={mat} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedMaterials.includes(mat)}
                  onChange={() => toggleMulti("material", mat)}
                  className="accent-[#642E3D] w-3.5 h-3.5"
                />
                <span className="text-xs">{mat}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CollectionExplorer({
  collection,
  products,
  totalCount,
  page,
  totalPages,
  facets,
}: CollectionExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedSizes = searchParams.getAll("size");
  const selectedColors = searchParams.getAll("color");
  const selectedMaterials = searchParams.getAll("material");
  const selectedCats = searchParams.getAll("cat");
  const currentSort = searchParams.get("sort") || "bestselling";
  const inStockOnly = searchParams.get("inStock") === "true";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";

  const [staticView, setStaticView] = useState<{
    products: ProductCardData[];
    totalCount: number;
    page: number;
    totalPages: number;
  } | null>(null);

  React.useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    let active = true;
    const minP = searchParams.get("minPrice") || "";
    const maxP = searchParams.get("maxPrice") || "";
    staticFilterCollectionClient(collection.handle, {
      sizes: searchParams.getAll("size"),
      colors: searchParams.getAll("color"),
      materials: searchParams.getAll("material"),
      categories: searchParams.getAll("cat"),
      minPriceCents: minP ? Number(minP) * 100 : undefined,
      maxPriceCents: maxP ? Number(maxP) * 100 : undefined,
      inStockOnly: searchParams.get("inStock") === "true",
      sort: (searchParams.get("sort") || "bestselling") as SortOption,
      page: Math.max(1, Number(searchParams.get("page") || page)),
      pageSize: 24,
    }).then((res) => {
      if (active) setStaticView(res);
    });
    return () => {
      active = false;
    };
  }, [collection.handle, searchParams, page]);

  const activeProducts = IS_STATIC_EXPORT && staticView ? staticView.products : products;
  const activeTotalCount = IS_STATIC_EXPORT && staticView ? staticView.totalCount : totalCount;
  const activePage = IS_STATIC_EXPORT && staticView ? staticView.page : page;
  const activeTotalPages = IS_STATIC_EXPORT && staticView ? staticView.totalPages : totalPages;

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams.toString());
    mutate(next);
    next.delete("page");
    router.push(`/collections/${collection.handle}?${next.toString()}`, {
      scroll: false,
    });
  };

  const toggleMulti = (key: string, value: string) => {
    updateParams((p) => {
      const existing = p.getAll(key);
      p.delete(key);
      if (existing.includes(value)) {
        existing.filter((x) => x !== value).forEach((x) => p.append(key, x));
      } else {
        [...existing, value].forEach((x) => p.append(key, x));
      }
    });
  };

  const clearAllFilters = () => {
    router.push(`/collections/${collection.handle}`, { scroll: false });
  };

  const goToPage = (targetPage: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) next.delete("page");
    else next.set("page", String(targetPage));
    router.push(`/collections/${collection.handle}?${next.toString()}`);
  };

  const hasActiveFilters =
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    selectedMaterials.length > 0 ||
    selectedCats.length > 0 ||
    inStockOnly ||
    Boolean(minPrice || maxPrice);

  const filterPanelProps: FilterPanelProps = {
    hasActiveFilters,
    clearAllFilters,
    inStockOnly,
    updateParams,
    facets,
    selectedCats,
    toggleMulti,
    minPrice,
    maxPrice,
    selectedSizes,
    selectedColors,
    selectedMaterials,
  };

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-screen">
      {/* Editorial Collection Banner */}
      <section className="relative bg-[#E8DDD2]/65 border-b border-[#E8DDD2] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
          <div className="lg:col-span-7 space-y-3">
            <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.2em] text-[#302723]/60">
              <Link href="/" className="hover:text-[#642E3D]">
                Home
              </Link>{" "}
              / <span className="text-[#302723]">{collection.title}</span>
            </nav>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-light">
              {collection.title}
            </h1>
            <p className="text-sm sm:text-base text-[#302723]/80 max-w-2xl leading-relaxed">
              {collection.description}
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-[#642E3D] pt-1">
              {activeTotalCount} {activeTotalCount === 1 ? "Style" : "Styles"} Available
            </p>
          </div>
          {collection.bannerUrl && (
            <div className="lg:col-span-5 flex justify-end">
              <div className="relative w-full max-w-sm aspect-[16/10] overflow-hidden bg-[#302723]/10 border border-[#E8DDD2]">
                <Image
                  src={getOptimizedImageUrl(collection.bannerUrl, null, null, 900)}
                  alt={collection.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 384px"
                  className="object-cover object-center"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Toolbar & Grid */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 lg:py-14">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-[#E8DDD2]">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#302723] text-xs uppercase tracking-[0.16em] shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <p className="hidden lg:block text-xs uppercase tracking-[0.18em] text-[#302723]/65">
            Showing {activeProducts.length} of {activeTotalCount} pieces
          </p>

          <div className="flex items-center gap-2 ml-auto min-w-0">
            <label
              htmlFor="collection-sort"
              className="sr-only sm:not-sr-only text-[11px] uppercase tracking-[0.16em] text-[#302723]/65 whitespace-nowrap"
            >
              Sort by
            </label>
            <select
              id="collection-sort"
              value={currentSort}
              onChange={(e) =>
                updateParams((p) => {
                  p.set("sort", e.target.value);
                })
              }
              className="bg-white border border-[#E8DDD2] px-2.5 sm:px-3 py-2 text-xs uppercase tracking-[0.1em] max-w-[170px] sm:max-w-none focus:outline-none focus:border-[#302723]"
            >
              <option value="bestselling">Bestselling</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Active filter pills */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {selectedCats.map((c) => (
              <button
                key={`cat-${c}`}
                type="button"
                onClick={() => toggleMulti("cat", c)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8DDD2] text-xs"
              >
                {c} <X className="w-3 h-3" />
              </button>
            ))}
            {selectedSizes.map((s) => (
              <button
                key={`sz-${s}`}
                type="button"
                onClick={() => toggleMulti("size", s)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8DDD2] text-xs"
              >
                Size: {s} <X className="w-3 h-3" />
              </button>
            ))}
            {selectedColors.map((col) => (
              <button
                key={`col-${col}`}
                type="button"
                onClick={() => toggleMulti("color", col)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8DDD2] text-xs"
              >
                {col} <X className="w-3 h-3" />
              </button>
            ))}
            {selectedMaterials.map((m) => (
              <button
                key={`mat-${m}`}
                type="button"
                onClick={() => toggleMulti("material", m)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8DDD2] text-xs"
              >
                {m} <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-28 self-start">
            <FilterPanel {...filterPanelProps} />
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {activeProducts.length === 0 ? (
              <div className="py-20 text-center bg-white border border-[#E8DDD2] space-y-4">
                <p className="font-editorial text-3xl">
                  No pieces match those filters
                </p>
                <p className="text-sm text-[#302723]/70">
                  Adjust your selected size, color shade, or price criteria to view more styles.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-6 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-10">
                {activeProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {activeTotalPages > 1 && (
              <div className="mt-14 pt-8 border-t border-[#E8DDD2] flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => goToPage(activePage - 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 border border-[#E8DDD2] text-xs uppercase tracking-widest disabled:opacity-40 hover:border-[#302723]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                {Array.from({ length: activeTotalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === activeTotalPages ||
                      Math.abs(p - activePage) <= 2
                  )
                  .map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToPage(p)}
                      className={`w-9 h-9 text-xs border transition-colors ${
                        p === activePage
                          ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                          : "border-[#E8DDD2] bg-white hover:border-[#302723]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={activePage >= activeTotalPages}
                  onClick={() => goToPage(activePage + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 border border-[#E8DDD2] text-xs uppercase tracking-widest disabled:opacity-40 hover:border-[#302723]"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[#302723]/55 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              onClick={(e) => e.stopPropagation()}
              className="w-[85vw] max-w-sm h-full bg-[#F8F5F0] p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E8DDD2]">
                <h2 className="font-editorial text-2xl">Filter Styles</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterPanel {...filterPanelProps} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
