"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { compareSizes, discountPercent, formatPrice } from "@/lib/format";
import { getOptimizedImageUrl, pickBestVideoUrl } from "@/lib/media";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard, ProductCardData } from "@/components/catalog/ProductCard";
import { SizeGuideModal } from "./SizeGuideModal";
import { IS_STATIC_EXPORT, staticAddReview, staticGetLocalReviews } from "@/lib/static-client";

interface ProductDetailProps {
  product: {
    id: string;
    slug: string;
    styleNumber: string | null;
    title: string;
    description: string;
    descriptionHtml: string | null;
    productType: string;
    category: string;
    eyebrowAesthetic: string | null;
    fabricComposition: string | null;
    careInstructions: string | null;
    fitNotes: string | null;
    detailsJson: unknown;
    specificationsJson: unknown;
    sizeGuideType: string;
    isSet: boolean;
    basePriceCents: number;
    compareAtPriceCents: number | null;
    avgRating: number;
    reviewCount: number;
    colorways: {
      id: string;
      sourceHandle: string;
      colorName: string;
      swatchHex: string | null;
      swatchImageUrl: string | null;
      swatchCloudinaryUrl: string | null;
      available: boolean;
    }[];
    variants: {
      id: string;
      colorwayId: string;
      sku: string;
      colorName: string;
      sizeName: string;
      priceCents: number;
      compareAtPriceCents: number | null;
      inventoryQty: number;
      available: boolean;
      imageUrl: string | null;
      cloudinaryUrl: string | null;
    }[];
    media: {
      id: string;
      colorwayId: string | null;
      mediaType: "IMAGE" | "VIDEO";
      role: string;
      url: string;
      cloudinaryUrl: string | null;
      cloudinaryPublicId: string | null;
      previewImageUrl: string | null;
      videoSourcesJson: unknown;
      altText: string | null;
      width: number | null;
      height: number | null;
    }[];
    collections: { collection: { handle: string; title: string } }[];
    reviews: {
      id: string;
      authorName: string;
      rating: number;
      title: string | null;
      body: string;
      fitFeedback: string;
      verifiedPurchase: boolean;
      createdAt: string | Date;
    }[];
  };
  initialColorwayId: string | null;
  relatedProducts: { relationType: string; product: ProductCardData }[];
}

export function ProductDetailClient({
  product,
  initialColorwayId,
  relatedProducts,
}: ProductDetailProps) {
  const router = useRouter();
  const { addToCart, wishlistIds, toggleWishlist, showToast } = useStore();

  const [selectedColorwayId, setSelectedColorwayId] = useState<string>(
    initialColorwayId || product.colorways[0]?.id || ""
  );
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [busyAction, setBusyAction] = useState<"bag" | "buy" | null>(null);
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "care" | "fit">("description");

  // Review state
  const [reviews, setReviews] = useState(product.reviews);
  React.useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const localRevs = staticGetLocalReviews(product.id);
      if (localRevs.length > 0) setReviews([...localRevs, ...product.reviews]);
    });
    return () => {
      active = false;
    };
  }, [product.id, product.reviews]);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revFit, setRevFit] = useState<"RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE">("TRUE_TO_SIZE");
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);

  const activeColorway =
    product.colorways.find((c) => c.id === selectedColorwayId) || product.colorways[0];

  const colorwayVariants = useMemo(() => {
    const list = product.variants.filter(
      (v) => !activeColorway || v.colorwayId === activeColorway.id
    );
    return [...list].sort((a, b) => compareSizes(a.sizeName, b.sizeName));
  }, [product.variants, activeColorway]);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(() => {
    const firstAvail = colorwayVariants.find((v) => v.available && v.inventoryQty > 0);
    return firstAvail?.id || colorwayVariants[0]?.id || "";
  });

  const activeVariant =
    colorwayVariants.find((v) => v.id === selectedVariantId) ||
    colorwayVariants.find((v) => v.available && v.inventoryQty > 0) ||
    colorwayVariants[0];

  const colorwayMedia = useMemo(() => {
    const filtered = product.media.filter(
      (m) => !activeColorway || m.colorwayId === activeColorway.id
    );
    return filtered.length > 0 ? filtered : product.media;
  }, [product.media, activeColorway]);

  const activeMedia = colorwayMedia[activeMediaIdx] || colorwayMedia[0];
  const detailsObj = (product.detailsJson || {}) as {
    reasonsToCommit?: string[];
    details?: string[];
    fit?: string[];
    guideQA?: { question: string; answer: string }[];
  };

  const handleSelectColor = (cwId: string) => {
    setSelectedColorwayId(cwId);
    setActiveMediaIdx(0);
    const nextList = product.variants
      .filter((v) => v.colorwayId === cwId)
      .sort((a, b) => compareSizes(a.sizeName, b.sizeName));
    // Try keeping same size name if available
    const currentSize = activeVariant?.sizeName;
    const sameSize = nextList.find(
      (v) => v.sizeName === currentSize && v.available && v.inventoryQty > 0
    );
    const firstAvail = nextList.find((v) => v.available && v.inventoryQty > 0);
    setSelectedVariantId(sameSize?.id || firstAvail?.id || nextList[0]?.id || "");
    setQuantity(1);
  };

  const handleAddToBag = async (redirectToCheckout = false) => {
    if (!activeVariant || !activeVariant.available || activeVariant.inventoryQty <= 0) {
      showToast("Please select an available size");
      return;
    }
    setBusyAction(redirectToCheckout ? "buy" : "bag");
    const ok = await addToCart(activeVariant.id, quantity, !redirectToCheckout);
    setBusyAction(null);
    if (ok && redirectToCheckout) {
      router.push("/checkout");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    try {
      if (IS_STATIC_EXPORT) {
        const rev = staticAddReview(product.id, {
          authorName: revName,
          rating: revRating,
          title: revTitle,
          body: revBody,
          fitFeedback: revFit,
        });
        setReviews((prev) => [rev, ...prev]);
        setReviewFormOpen(false);
        setRevName("");
        setRevTitle("");
        setRevBody("");
        showToast("Review saved in browser session");
        return;
      }
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: revName,
          rating: revRating,
          title: revTitle,
          body: revBody,
          fitFeedback: revFit,
        }),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setReviewFormOpen(false);
        setRevName("");
        setRevTitle("");
        setRevBody("");
        showToast("Thank you for sharing your review");
      } else {
        showToast(data.error || "Could not submit review");
      }
    } finally {
      setRevSubmitting(false);
    }
  };

  const priceCents = activeVariant?.priceCents ?? product.basePriceCents;
  const compareCents = activeVariant?.compareAtPriceCents ?? product.compareAtPriceCents;
  const pctOff = discountPercent(priceCents, compareCents);
  const inWishlist = wishlistIds.includes(product.id);
  const isAvailable = Boolean(activeVariant?.available && activeVariant.inventoryQty > 0);
  const maxQty = Math.min(10, Math.max(1, activeVariant?.inventoryQty ?? 1));

  const primaryBreadcrumbCollection = product.collections[0]?.collection;

  return (
    <div className="bg-[#F8F5F0] text-[#302723]">
      {/* Breadcrumb */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-6 pb-4">
        <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.2em] text-[#302723]/60 flex items-center gap-2 flex-wrap">
          <Link href="/" className="hover:text-[#642E3D]">Home</Link>
          <span>/</span>
          <Link
            href={
              primaryBreadcrumbCollection
                ? `/collections/${primaryBreadcrumbCollection.handle}`
                : `/collections/${product.category}`
            }
            className="hover:text-[#642E3D]"
          >
            {primaryBreadcrumbCollection?.title || product.productType}
          </Link>
          <span>/</span>
          <span className="text-[#302723] truncate">{product.title}</span>
        </nav>
      </div>

      {/* Main Two-Column PDP */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 pb-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* LEFT: Media Gallery + Video Player */}
        <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
          {/* Thumbnails */}
          <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto md:max-h-[760px] shrink-0 pb-1">
            {colorwayMedia.map((med, idx) => {
              const thumbUrl =
                med.mediaType === "VIDEO"
                  ? med.previewImageUrl || ""
                  : getOptimizedImageUrl(med.url, med.cloudinaryUrl, med.cloudinaryPublicId, 200);
              const active = idx === activeMediaIdx;
              return (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  aria-label={
                    med.mediaType === "VIDEO"
                      ? `Play product video ${idx + 1}`
                      : `View image ${idx + 1}`
                  }
                  className={`relative w-16 h-24 md:w-20 md:h-28 shrink-0 overflow-hidden bg-[#E8DDD2] border transition-all ${
                    active ? "border-[#302723] ring-1 ring-[#302723]" : "border-[#E8DDD2] opacity-75 hover:opacity-100"
                  }`}
                >
                  {thumbUrl && (
                    <Image
                      src={thumbUrl}
                      alt={med.altText || product.title}
                      fill
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  )}
                  {med.mediaType === "VIDEO" && (
                    <span className="absolute inset-0 bg-[#302723]/35 flex items-center justify-center text-white">
                      <Play className="w-5 h-5 fill-current" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Primary Stage */}
          <div className="relative flex-1 aspect-[2/3] bg-[#E8DDD2]/50 overflow-hidden group">
            <AnimatePresence mode="wait">
              {activeMedia && activeMedia.mediaType === "VIDEO" ? (
                <motion.div
                  key={activeMedia.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full bg-black"
                >
                  {(() => {
                    const { mp4Url } = pickBestVideoUrl(activeMedia.videoSourcesJson);
                    const src = mp4Url || activeMedia.url;
                    return (
                      <video
                        key={src}
                        src={src}
                        poster={activeMedia.previewImageUrl || undefined}
                        controls
                        autoPlay
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    );
                  })()}
                </motion.div>
              ) : activeMedia ? (
                <motion.div
                  key={activeMedia.id}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.28 }}
                  className="relative w-full h-full cursor-zoom-in"
                  onClick={() => setZoomOpen(true)}
                >
                  <Image
                    src={getOptimizedImageUrl(
                      activeMedia.url,
                      activeMedia.cloudinaryUrl,
                      activeMedia.cloudinaryPublicId,
                      1500
                    )}
                    alt={activeMedia.altText || product.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomOpen(true);
                    }}
                    aria-label="Zoom image"
                    className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-[#F8F5F0]/90 flex items-center justify-center text-[#302723] shadow-md hover:bg-white"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Prev / Next arrows for mobile & desktop */}
            {colorwayMedia.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() =>
                    setActiveMediaIdx((i) => (i - 1 + colorwayMedia.length) % colorwayMedia.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#F8F5F0]/85 flex items-center justify-center text-[#302723] shadow hover:bg-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() => setActiveMediaIdx((i) => (i + 1) % colorwayMedia.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#F8F5F0]/85 flex items-center justify-center text-[#302723] shadow hover:bg-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* RIGHT: Sticky Purchase Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6 bg-white p-6 sm:p-8 border border-[#E8DDD2]">
          <div className="space-y-2 border-b border-[#E8DDD2] pb-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
                {product.eyebrowAesthetic || product.productType}
                {product.styleNumber ? ` · ${product.styleNumber}` : ""}
              </p>
              {reviews.length > 0 && (
                <a href="#reviews" className="inline-flex items-center gap-1 text-xs text-[#302723]">
                  <Star className="w-3.5 h-3.5 fill-[#642E3D] text-[#642E3D]" />
                  <span>{product.avgRating.toFixed(1)}</span>
                  <span className="text-[#302723]/55">({reviews.length})</span>
                </a>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-light leading-tight">
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-xl font-medium text-[#302723]">
                {formatPrice(priceCents, true)}
              </span>
              {compareCents && compareCents > priceCents && (
                <>
                  <span className="text-sm line-through text-[#302723]/45">
                    {formatPrice(compareCents, true)}
                  </span>
                  {pctOff && (
                    <span className="text-[10px] uppercase tracking-[0.18em] bg-[#642E3D] text-white px-2 py-0.5">
                      Save {pctOff}%
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Color Swatches */}
          {product.colorways.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.18em] text-[#302723]/70">
                  Color:{" "}
                  <strong className="text-[#302723] font-medium">
                    {activeColorway?.colorName}
                  </strong>
                </span>
                <span className="text-[11px] text-[#302723]/55">
                  {product.colorways.length}{" "}
                  {product.colorways.length === 1 ? "shade" : "shades"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colorways.map((cw) => {
                  const selected = cw.id === activeColorway?.id;
                  const swatchImg = cw.swatchCloudinaryUrl || cw.swatchImageUrl;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      onClick={() => handleSelectColor(cw.id)}
                      title={cw.colorName}
                      aria-label={`Select shade ${cw.colorName}`}
                      className={`relative w-8 h-8 rounded-full overflow-hidden transition-transform ${
                        selected
                          ? "ring-2 ring-[#302723] ring-offset-2 scale-105"
                          : "ring-1 ring-[#302723]/20 hover:scale-105"
                      }`}
                      style={{ backgroundColor: cw.swatchHex || "#E8DDD2" }}
                    >
                      {swatchImg && (
                        <Image
                          src={swatchImg}
                          alt={cw.colorName}
                          fill
                          sizes="32px"
                          className="object-cover"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-[#302723]/70">
                Size:{" "}
                <strong className="text-[#302723] font-medium">
                  {activeVariant?.sizeName || "Select"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-[#642E3D] hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-60 overflow-y-auto pr-1">
              {colorwayVariants.map((v) => {
                const selected = v.id === activeVariant?.id;
                const avail = v.available && v.inventoryQty > 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!avail}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`py-2.5 px-2 text-xs border transition-colors ${
                      selected
                        ? "bg-[#302723] text-[#F8F5F0] border-[#302723] font-medium"
                        : avail
                        ? "bg-[#F8F5F0]/60 border-[#E8DDD2] hover:border-[#302723] text-[#302723]"
                        : "bg-[#F8F5F0]/30 border-[#E8DDD2]/60 text-[#302723]/30 line-through cursor-not-allowed"
                    }`}
                  >
                    {v.sizeName}
                  </button>
                );
              })}
            </div>

            {/* Stock & SKU */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isAvailable
                    ? activeVariant && activeVariant.inventoryQty <= 4
                      ? "text-[#642E3D]"
                      : "text-[#302723]"
                    : "text-[#642E3D]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isAvailable ? "bg-emerald-700" : "bg-[#642E3D]"
                  }`}
                />
                {isAvailable
                  ? activeVariant && activeVariant.inventoryQty <= 4
                    ? `Low Stock — Only ${activeVariant.inventoryQty} remaining`
                    : `In Stock (${activeVariant?.inventoryQty} ready to ship)`
                  : "Currently Out of Stock"}
              </span>
              {activeVariant && (
                <span className="text-[10px] uppercase tracking-wider text-[#302723]/50">
                  SKU: {activeVariant.sku}
                </span>
              )}
            </div>
          </div>

          {/* Quantity & Purchase Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#302723]/30 bg-[#F8F5F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 hover:bg-[#E8DDD2]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 hover:bg-[#E8DDD2]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!isAvailable || busyAction !== null}
                onClick={() => void handleAddToBag(false)}
                className="flex-1 py-3.5 bg-[#302723] hover:bg-[#642E3D] disabled:bg-[#302723]/35 text-[#F8F5F0] text-xs uppercase tracking-[0.22em] font-medium transition-colors"
              >
                {busyAction === "bag"
                  ? "Adding..."
                  : isAvailable
                  ? `Add to Bag — ${formatPrice(priceCents * quantity, true)}`
                  : "Out of Stock"}
              </button>

              <button
                type="button"
                onClick={() => void toggleWishlist(product.id, activeVariant?.id)}
                aria-label="Save to wishlist"
                className="p-3.5 border border-[#E8DDD2] hover:border-[#642E3D] transition-colors"
              >
                <Heart
                  className="w-4 h-4"
                  fill={inWishlist ? "#642E3D" : "none"}
                  stroke={inWishlist ? "#642E3D" : "currentColor"}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={!isAvailable || busyAction !== null}
              onClick={() => void handleAddToBag(true)}
              className="w-full py-3.5 border border-[#302723] hover:bg-[#E8DDD2]/50 disabled:opacity-40 text-xs uppercase tracking-[0.22em] font-medium transition-colors"
            >
              {busyAction === "buy" ? "Preparing Checkout..." : "Buy Now"}
            </button>
          </div>

          {/* Delivery, Shipping & Returns */}
          <div className="pt-4 border-t border-[#E8DDD2] space-y-2.5 text-xs text-[#302723]/80">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#642E3D] shrink-0 mt-0.5" />
              <p>
                <strong>Complimentary US shipping</strong> on orders over $75. Dispatches within 1–2 business days (Est. arrival 4–6 days).
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <RefreshCw className="w-4 h-4 text-[#642E3D] shrink-0 mt-0.5" />
              <p>
                <strong>30-day returns & complimentary size exchanges</strong> (unworn with original tags & hygiene liners intact).
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#642E3D] shrink-0 mt-0.5" />
              <p>
                Verified authentic SYRN atelier craftsmanship & encrypted checkout.
              </p>
            </div>
          </div>

          {/* Key Highlights */}
          {detailsObj.reasonsToCommit && detailsObj.reasonsToCommit.length > 0 && (
            <div className="pt-4 border-t border-[#E8DDD2]">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#642E3D] mb-2.5">
                Why You&apos;ll Love It
              </p>
              <ul className="space-y-1.5 text-xs text-[#302723]/85">
                {detailsObj.reasonsToCommit.map((item, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#642E3D] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* BELOW FOLD: Description, Specifications, Fabric & Care, Fit */}
      <section className="bg-white border-y border-[#E8DDD2] py-14 lg:py-20">
        <div className="max-w-5xl mx-auto px-6 lg:px-10">
          <div className="flex flex-wrap gap-6 border-b border-[#E8DDD2] pb-4 mb-8">
            {[
              { id: "description", label: "Editorial Description" },
              { id: "specs", label: "Fabric & Specifications" },
              { id: "care", label: "Care Instructions" },
              { id: "fit", label: "Fit & Styling Guide" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`text-xs uppercase tracking-[0.2em] pb-2 border-b-2 transition-colors ${
                  activeTab === t.id
                    ? "border-[#642E3D] text-[#302723] font-medium"
                    : "border-transparent text-[#302723]/55 hover:text-[#302723]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === "description" && (
            <div className="space-y-5 text-sm sm:text-base text-[#302723]/85 leading-relaxed">
              <p>{product.description}</p>
              {detailsObj.details && detailsObj.details.length > 0 && (
                <ul className="list-disc pl-5 space-y-2 pt-2">
                  {detailsObj.details.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "specs" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="p-5 bg-[#F8F5F0] border border-[#E8DDD2] space-y-2">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#642E3D]">
                  Fabric Composition
                </p>
                <p className="text-[#302723]/85">
                  {product.fabricComposition || "Refer to garment care label for exact fiber percentages."}
                </p>
              </div>
              <div className="p-5 bg-[#F8F5F0] border border-[#E8DDD2] space-y-2">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#642E3D]">
                  Technical Details
                </p>
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#302723]/60">Style Number</dt>
                    <dd>{product.styleNumber || "Atelier Archive"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#302723]/60">Silhouette Type</dt>
                    <dd>{product.productType}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#302723]/60">Collection Mood</dt>
                    <dd>{product.eyebrowAesthetic || "SYRN Signature"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#302723]/60">Available Shades</dt>
                    <dd>{product.colorways.length}</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {activeTab === "care" && (
            <div className="p-6 bg-[#F8F5F0] border border-[#E8DDD2] text-sm leading-relaxed space-y-3">
              <p className="font-editorial text-2xl">Delicate Care Ritual</p>
              <p className="text-[#302723]/85">
                {product.careInstructions ||
                  "Follow the care label supplied with this piece. Hand wash cold with mild lingerie detergent and lay flat to dry."}
              </p>
            </div>
          )}

          {activeTab === "fit" && (
            <div className="space-y-4 text-sm text-[#302723]/85">
              {product.fitNotes && <p className="leading-relaxed">{product.fitNotes}</p>}
              {detailsObj.guideQA && detailsObj.guideQA.length > 0 && (
                <div className="space-y-3 pt-2">
                  {detailsObj.guideQA.map((qa, i) => (
                    <div key={i} className="p-4 bg-[#F8F5F0] border border-[#E8DDD2]">
                      <p className="font-medium text-[#302723] mb-1">{qa.question}</p>
                      <p className="text-xs text-[#302723]/75">{qa.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* GENUINE CUSTOMER REVIEWS */}
      <section id="reviews" className="max-w-5xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-1">
              Verified Client Impressions
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-light">
              Customer Reviews ({reviews.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setReviewFormOpen((v) => !v)}
            className="px-6 py-2.5 border border-[#302723] hover:bg-[#302723] hover:text-[#F8F5F0] text-xs uppercase tracking-[0.18em] transition-colors self-start"
          >
            {reviewFormOpen ? "Cancel" : "Write a Review"}
          </button>
        </div>

        {reviewFormOpen && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-10 p-6 bg-white border border-[#E8DDD2] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="Your name"
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
              <select
                value={revFit}
                onChange={(e) => setRevFit(e.target.value as typeof revFit)}
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              >
                <option value="TRUE_TO_SIZE">True to Size</option>
                <option value="RUNS_SMALL">Runs Small</option>
                <option value="RUNS_LARGE">Runs Large</option>
              </select>
            </div>
            <input
              type="text"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review headline"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <textarea
              required
              rows={3}
              value={revBody}
              onChange={(e) => setRevBody(e.target.value)}
              placeholder="Share your thoughts on fit, fabric, and comfort..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <button
              type="submit"
              disabled={revSubmitting}
              className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              {revSubmitting ? "Submitting..." : "Publish Review"}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-[#302723]/65 bg-white p-6 border border-[#E8DDD2]">
            No client reviews yet for this silhouette. Be the first to share your fit notes.
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="bg-white p-6 border border-[#E8DDD2] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{r.authorName}</span>
                    {r.verifiedPurchase && (
                      <span className="text-[10px] uppercase tracking-wider bg-[#E8DDD2] px-2 py-0.5 text-[#642E3D]">
                        Verified Buyer
                      </span>
                    )}
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#642E3D] text-[#642E3D]" />
                    ))}
                  </div>
                </div>
                {r.title && <p className="font-editorial text-xl">{r.title}</p>}
                <p className="text-sm text-[#302723]/80">{r.body}</p>
                <p className="text-[10px] uppercase tracking-widest text-[#302723]/55">
                  Fit feedback: {r.fitFeedback.replace(/_/g, " ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MATCHING / COMPLETE THE LOOK */}
      {relatedProducts.length > 0 && (
        <section className="bg-white border-t border-[#E8DDD2] py-16 lg:py-20">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
            <div className="mb-10">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-2">
                Complete the Look
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-light">
                Matching & Complementary Pieces
              </h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {relatedProducts.slice(0, 4).map((rel) => (
                <ProductCard key={rel.product.id} product={rel.product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Zoom Lightbox Modal */}
      {zoomOpen && activeMedia && activeMedia.mediaType === "IMAGE" && (
        <div
          className="fixed inset-0 z-[90] bg-[#302723]/92 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-6 right-6 text-white p-2 hover:text-[#C49B98]"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="relative w-full max-w-4xl h-[86vh]">
            <Image
              src={getOptimizedImageUrl(
                activeMedia.url,
                activeMedia.cloudinaryUrl,
                activeMedia.cloudinaryPublicId,
                1920
              )}
              alt={activeMedia.altText || product.title}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={product.sizeGuideType}
      />
    </div>
  );
}
