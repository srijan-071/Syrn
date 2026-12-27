"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { discountPercent, formatPrice, compareSizes } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";
import { useStore } from "@/components/providers/StoreProvider";

export interface CardColorway {
  id: string;
  sourceHandle: string;
  colorName: string;
  colorCode: string | null;
  swatchHex: string | null;
  swatchImageUrl: string | null;
  swatchCloudinaryUrl: string | null;
  available: boolean;
}

export interface CardMedia {
  id: string;
  colorwayId: string | null;
  mediaType: "IMAGE" | "VIDEO";
  role: string;
  url: string;
  cloudinaryUrl: string | null;
  cloudinaryPublicId: string | null;
  previewImageUrl: string | null;
  altText: string | null;
}

export interface CardVariant {
  id: string;
  colorwayId: string;
  sku: string;
  colorName: string;
  sizeName: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  inventoryQty: number;
  available: boolean;
}

export interface ProductCardData {
  id: string;
  slug: string;
  title: string;
  category: string;
  eyebrowAesthetic: string | null;
  basePriceCents: number;
  compareAtPriceCents: number | null;
  isBestseller: boolean;
  isNewArrival: boolean;
  colorways: CardColorway[];
  media: CardMedia[];
  variants: CardVariant[];
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const [selectedColorId, setSelectedColorId] = useState<string>(
    product.colorways[0]?.id ?? ""
  );
  const [quickOpen, setQuickOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  const activeColorway =
    product.colorways.find((c) => c.id === selectedColorId) ?? product.colorways[0];

  const colorwayImages = useMemo(() => {
    const filtered = product.media.filter(
      (m) => m.mediaType === "IMAGE" && (!activeColorway || m.colorwayId === activeColorway.id)
    );
    return filtered.length > 0
      ? filtered
      : product.media.filter((m) => m.mediaType === "IMAGE");
  }, [product.media, activeColorway]);

  const primaryImg = colorwayImages[0];
  const secondaryImg = colorwayImages[1] ?? colorwayImages[0];

  const primaryUrl = getOptimizedImageUrl(
    primaryImg?.url,
    primaryImg?.cloudinaryUrl,
    primaryImg?.cloudinaryPublicId,
    480
  );
  const secondaryUrl = getOptimizedImageUrl(
    secondaryImg?.url,
    secondaryImg?.cloudinaryUrl,
    secondaryImg?.cloudinaryPublicId,
    480
  );

  const activeVariants = useMemo(() => {
    const list = product.variants.filter(
      (v) => !activeColorway || v.colorwayId === activeColorway.id
    );
    return [...list].sort((a, b) => compareSizes(a.sizeName, b.sizeName));
  }, [product.variants, activeColorway]);

  const inWishlist = wishlistIds.includes(product.id);
  const pctOff = discountPercent(product.basePriceCents, product.compareAtPriceCents);
  const productHref = activeColorway
    ? `/products/${activeColorway.sourceHandle}`
    : `/products/${product.slug}`;

  const handleQuickAdd = async (variant: CardVariant) => {
    if (!variant.available || variant.inventoryQty <= 0) return;
    setAdding(variant.id);
    await addToCart(variant.id, 1, true);
    setAdding(null);
    setQuickOpen(false);
  };

  return (
    <article className="group flex flex-col">
      <div
        className="relative aspect-[2/3] w-full overflow-hidden bg-[#E8DDD2]/50"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setQuickOpen(false)}
      >
        <Link href={productHref} className="block relative w-full h-full">
          {primaryUrl ? (
            <>
              <Image
                src={primaryUrl}
                alt={primaryImg?.altText || product.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-cover object-top transition-opacity duration-500 ${
                  hovered && secondaryUrl ? "group-hover:opacity-0" : ""
                }`}
              />
              {hovered && secondaryUrl && (
                <Image
                  src={secondaryUrl}
                  alt={secondaryImg?.altText || `${product.title} alternate view`}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover object-top opacity-0 transition-all duration-700 group-hover:opacity-100 group-hover:scale-[1.03]"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs uppercase tracking-widest text-[#302723]/40">
              {product.title}
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {pctOff && (
            <span className="bg-[#642E3D] text-[#F8F5F0] text-[10px] tracking-[0.18em] uppercase px-2.5 py-1">
              -{pctOff}%
            </span>
          )}
          {product.isNewArrival && !pctOff && (
            <span className="bg-[#F8F5F0]/95 text-[#302723] text-[10px] tracking-[0.18em] uppercase px-2.5 py-1">
              New
            </span>
          )}
          {product.isBestseller && !product.isNewArrival && !pctOff && (
            <span className="bg-[#E8DDD2]/95 text-[#302723] text-[10px] tracking-[0.18em] uppercase px-2.5 py-1">
              Icon
            </span>
          )}
        </div>

        {/* Wishlist icon */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void toggleWishlist(product.id, activeVariants[0]?.id)}
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
            className="w-8 h-8 rounded-full bg-[#F8F5F0]/90 hover:bg-[#FFFFFF] flex items-center justify-center text-[#302723] transition-colors shadow-sm"
          >
            <Heart
              className="w-3.5 h-3.5"
              fill={inWishlist ? "#642E3D" : "none"}
              stroke={inWishlist ? "#642E3D" : "currentColor"}
            />
          </button>
        </div>

        {/* Quick Add Overlay */}
        <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          {!quickOpen ? (
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="w-full py-2.5 bg-[#F8F5F0]/95 hover:bg-[#302723] text-[#302723] hover:text-[#F8F5F0] text-[11px] uppercase tracking-[0.2em] font-medium transition-colors flex items-center justify-center gap-1.5 backdrop-blur-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Quick Add
            </button>
          ) : (
            <div className="bg-[#F8F5F0]/95 backdrop-blur-md p-2.5 border border-[#E8DDD2] shadow-lg">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#302723]/70 mb-2">
                Select Size — {activeColorway?.colorName || "Default"}
              </p>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {activeVariants.slice(0, 12).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!v.available || v.inventoryQty <= 0 || adding === v.id}
                    onClick={() => void handleQuickAdd(v)}
                    className={`px-2 py-1 text-[10px] uppercase tracking-wider border transition-colors ${
                      v.available && v.inventoryQty > 0
                        ? "border-[#302723]/25 hover:bg-[#302723] hover:text-[#F8F5F0] text-[#302723]"
                        : "border-[#E8DDD2] text-[#302723]/30 line-through cursor-not-allowed"
                    }`}
                  >
                    {adding === v.id ? "…" : v.sizeName}
                  </button>
                ))}
                {activeVariants.length > 12 && (
                  <Link
                    href={productHref}
                    className="px-2 py-1 text-[10px] uppercase tracking-wider underline text-[#642E3D]"
                  >
                    +{activeVariants.length - 12} sizes
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="pt-3.5 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {product.eyebrowAesthetic && (
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#642E3D] mb-0.5">
                {product.eyebrowAesthetic}
              </p>
            )}
            <Link
              href={productHref}
              className="font-editorial text-[17px] leading-snug text-[#302723] hover:text-[#642E3D] transition-colors line-clamp-1"
            >
              {product.title}
            </Link>
          </div>
          <div className="text-right shrink-0">
            <span className="text-sm font-medium text-[#302723]">
              {formatPrice(product.basePriceCents)}
            </span>
            {product.compareAtPriceCents && product.compareAtPriceCents > product.basePriceCents && (
              <span className="block text-[11px] line-through text-[#302723]/45">
                {formatPrice(product.compareAtPriceCents)}
              </span>
            )}
          </div>
        </div>

        {/* Color Swatches */}
        {product.colorways.length > 0 && (
          <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
            {product.colorways.slice(0, 7).map((cw) => {
              const selected = cw.id === activeColorway?.id;
              const swatchImg = cw.swatchCloudinaryUrl || cw.swatchImageUrl;
              return (
                <button
                  key={cw.id}
                  type="button"
                  title={cw.colorName}
                  aria-label={`Select color ${cw.colorName}`}
                  onClick={() => setSelectedColorId(cw.id)}
                  className={`relative w-4 h-4 rounded-full overflow-hidden transition-transform ${
                    selected
                      ? "ring-1 ring-[#302723] ring-offset-2 ring-offset-[#F8F5F0] scale-110"
                      : "ring-1 ring-[#302723]/15 hover:scale-105"
                  }`}
                  style={{
                    backgroundColor: cw.swatchHex || "#E8DDD2",
                  }}
                >
                  {swatchImg && (
                    <Image
                      src={swatchImg}
                      alt={cw.colorName}
                      fill
                      sizes="16px"
                      className="object-cover"
                    />
                  )}
                </button>
              );
            })}
            {product.colorways.length > 7 && (
              <span className="text-[10px] text-[#302723]/60 pl-0.5">
                +{product.colorways.length - 7}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
