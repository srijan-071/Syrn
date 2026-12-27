"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard, ProductCardData } from "./ProductCard";
import { IS_STATIC_EXPORT, staticSearchClient } from "@/lib/static-client";

interface SearchResultsClientProps {
  initialQuery: string;
  initialProducts: ProductCardData[];
  initialPopularSearches: string[];
}

export function SearchResultsClient({
  initialQuery,
  initialProducts,
  initialPopularSearches,
}: SearchResultsClientProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const urlQuery = (sp.get("q") || initialQuery || "").trim();
  const [draft, setDraft] = useState<{ base: string; value: string } | null>(null);
  const inputVal = draft && draft.base === urlQuery ? draft.value : urlQuery;
  const [products, setProducts] = useState<ProductCardData[]>(initialProducts);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoading(true);
    });
    staticSearchClient(urlQuery, 36)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [urlQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 space-y-10">
        <div className="border-b border-[#E8DDD2] pb-6 space-y-4">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
            Archive Search
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            {urlQuery ? `Results for “${urlQuery}”` : "Search SYRN"}
          </h1>
          <form onSubmit={handleSubmit} className="flex max-w-xl gap-3">
            <input
              type="search"
              name="q"
              value={inputVal}
              onChange={(e) => setDraft({ base: urlQuery, value: e.target.value })}
              placeholder="Search styles, shades, fabrics, or SKUs..."
              className="flex-1 px-4 py-3 text-sm border border-[#302723]/25 bg-white focus:outline-none focus:border-[#302723]"
            />
            <button
              type="submit"
              className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <p className="text-sm text-[#302723]/65">Searching SYRN archive...</p>
        ) : urlQuery && products.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-12 text-center space-y-4">
            <p className="font-editorial text-3xl">No pieces found</p>
            <p className="text-sm text-[#302723]/70">
              Try a popular search or browse our full collection.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {initialPopularSearches.map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="px-4 py-2 bg-[#E8DDD2]/60 text-xs hover:bg-[#302723] hover:text-white"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
        ) : !urlQuery && products.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-10 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#642E3D]">
              Popular Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {initialPopularSearches.map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="px-4 py-2 bg-[#E8DDD2]/60 text-xs hover:bg-[#302723] hover:text-white"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
