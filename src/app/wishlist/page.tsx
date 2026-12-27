"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard, ProductCardData } from "@/components/catalog/ProductCard";
import { useStore } from "@/components/providers/StoreProvider";
import { IS_STATIC_EXPORT, staticGetWishlistEntries } from "@/lib/static-client";

interface WishlistEntry {
  id: string;
  productId: string;
  product: ProductCardData;
}

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [items, setItems] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (IS_STATIC_EXPORT) {
      staticGetWishlistEntries()
        .then((list) => {
          setItems(list);
          setLoading(false);
        })
        .catch(() => setLoading(false));
      return;
    }
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [wishlistIds]);

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="pb-6 mb-10 border-b border-[#E8DDD2] flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-2">
              Saved Archive
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-light">
              Your Wishlist ({items.length})
            </h1>
          </div>
          <Link
            href="/collections/all"
            className="text-xs uppercase tracking-[0.2em] underline hover:text-[#642E3D]"
          >
            Continue Browsing
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-[#302723]/65">Loading saved silhouettes...</p>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-14 text-center space-y-4">
            <Heart className="w-8 h-8 text-[#C49B98] mx-auto" />
            <h2 className="font-editorial text-3xl">Your wishlist is empty</h2>
            <p className="text-sm text-[#302723]/70 max-w-md mx-auto">
              Tap the heart on any bra, corset, bodysuit, or matching set to keep your curated favorites here.
            </p>
            <Link
              href="/collections/bestsellers"
              className="inline-block px-7 py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Explore Bestsellers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {items.map((entry) => (
              <ProductCard key={entry.id} product={entry.product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
