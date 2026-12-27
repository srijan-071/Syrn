"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HeartHandshake,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ProductCard, ProductCardData } from "@/components/catalog/ProductCard";
import { getOptimizedImageUrl } from "@/lib/media";
import { IS_STATIC_EXPORT, staticSubscribeNewsletter } from "@/lib/static-client";

interface BannerRecord {
  id: string;
  slot: string;
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  secondaryLabel: string | null;
  secondaryHref: string | null;
  desktopImgUrl: string;
  mobileImgUrl: string | null;
  videoUrl: string | null;
  position: number;
}

interface FeaturedCollection {
  id: string;
  handle: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  cloudinaryUrl: string | null;
  _count: { products: number };
}

interface CategoryTile {
  slug: string;
  title: string;
  count: number;
  imageUrl: string | null;
}

interface HomeClientProps {
  banners: BannerRecord[];
  featuredCollections: FeaturedCollection[];
  newArrivals: ProductCardData[];
  bestsellers: ProductCardData[];
  matchingSets: ProductCardData[];
  categoryShowcase: CategoryTile[];
}

const OCCASIONS = [
  {
    slug: "everyday-comfort",
    title: "Everyday Comfort",
    caption: "Weightless modal & unlined daily lift",
    badge: "01",
  },
  {
    slug: "date-night",
    title: "Date Night",
    caption: "Sculpted sheer lace & satin ribbons",
    badge: "02",
  },
  {
    slug: "bridal",
    title: "Bridal",
    caption: "Luminous ivory & heirloom tulle",
    badge: "03",
  },
  {
    slug: "special-gifts",
    title: "Special Gifts",
    caption: "Coordinated sets & keepsake wraps",
    badge: "04",
  },
  {
    slug: "weekend-lounge",
    title: "Weekend Lounge",
    caption: "Soft-touch knits & sleep essentials",
    badge: "05",
  },
];

export function HomeClient({
  banners,
  featuredCollections,
  newArrivals,
  bestsellers,
  matchingSets,
  categoryShowcase,
}: HomeClientProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const [heroMuted, setHeroMuted] = useState(true);
  const [heroPaused, setHeroPaused] = useState(false);
  const [bestsellerTab, setBestsellerTab] = useState<string>("all");
  const [campaignVideoOpen, setCampaignVideoOpen] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [newsletterMsg, setNewsletterMsg] = useState("");

  const heroBanner = banners.find((b) => b.slot === "HERO");
  const heroMobileBanner = banners.find((b) => b.slot === "HERO_MOBILE_VIDEO");
  const editorialBanner = banners.find((b) => b.slot === "EDITORIAL_CAMPAIGN");
  const brandStoryBanner = banners.find((b) => b.slot === "BRAND_STORY");
  const socialBanners = banners.filter((b) => b.slot === "SOCIAL_GALLERY");

  const toggleHeroPlay = () => {
    const nextPaused = !heroPaused;
    setHeroPaused(nextPaused);
    [desktopVideoRef.current, mobileVideoRef.current].forEach((vid) => {
      if (!vid) return;
      if (nextPaused) vid.pause();
      else void vid.play().catch(() => {});
    });
  };

  const toggleHeroMute = () => {
    const nextMuted = !heroMuted;
    setHeroMuted(nextMuted);
    [desktopVideoRef.current, mobileVideoRef.current].forEach((vid) => {
      if (vid) vid.muted = nextMuted;
    });
  };

  const filteredBestsellers = useMemo(() => {
    if (bestsellerTab === "all") return bestsellers.slice(0, 8);
    if (bestsellerTab === "bras") {
      return bestsellers.filter((p) => p.category === "bras" || p.category === "bralettes").slice(0, 8);
    }
    if (bestsellerTab === "panties") {
      return bestsellers.filter((p) => p.category === "panties").slice(0, 8);
    }
    return bestsellers.filter((p) => ["bodysuits", "corsets", "lingerie", "sets"].includes(p.category)).slice(0, 8);
  }, [bestsellers, bestsellerTab]);

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    const delta = dir === "left" ? -420 : 420;
    carouselRef.current.scrollBy({ left: delta, behavior: "smooth" });
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus("loading");
    try {
      if (IS_STATIC_EXPORT) {
        const res = staticSubscribeNewsletter(newsletterEmail);
        if (res.ok) {
          setNewsletterStatus("done");
          setNewsletterMsg("You are subscribed. Welcome to SYRN.");
          setNewsletterEmail("");
        } else {
          setNewsletterStatus("error");
          setNewsletterMsg(res.error);
        }
        return;
      }
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail, source: "homepage" }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewsletterStatus("done");
        setNewsletterMsg("You are subscribed. Welcome to SYRN.");
        setNewsletterEmail("");
      } else {
        setNewsletterStatus("error");
        setNewsletterMsg(data.error || "Please enter a valid email address.");
      }
    } catch {
      setNewsletterStatus("error");
      setNewsletterMsg("Network error. Please try again.");
    }
  };

  return (
    <div className="bg-[#F8F5F0] text-[#302723]">
      {/* SECTION 1: HERO — Full-width Campaign Film Composition */}
      <section className="relative min-h-[76vh] lg:min-h-[82vh] flex items-end overflow-hidden bg-[#302723]">
        {heroBanner?.videoUrl ? (
          <>
            <video
              ref={desktopVideoRef}
              src={heroBanner.videoUrl}
              poster={getOptimizedImageUrl(heroBanner.desktopImgUrl, null, null, 1920)}
              autoPlay
              muted={heroMuted}
              loop
              playsInline
              preload="auto"
              className="hidden md:block absolute inset-0 w-full h-full object-cover object-center"
            />
            <video
              ref={mobileVideoRef}
              src={heroMobileBanner?.videoUrl || heroBanner.videoUrl}
              poster={getOptimizedImageUrl(
                heroMobileBanner?.desktopImgUrl || heroBanner.mobileImgUrl || heroBanner.desktopImgUrl,
                null,
                null,
                1080
              )}
              autoPlay
              muted={heroMuted}
              loop
              playsInline
              preload="auto"
              className="md:hidden absolute inset-0 w-full h-full object-cover object-center"
            />
          </>
        ) : heroBanner ? (
          <>
            <Image
              src={getOptimizedImageUrl(heroBanner.desktopImgUrl, null, null, 1920)}
              alt={heroBanner.title}
              fill
              priority
              sizes="100vw"
              className="hidden md:block object-cover object-center opacity-85"
            />
            <Image
              src={getOptimizedImageUrl(
                heroBanner.mobileImgUrl || heroBanner.desktopImgUrl,
                null,
                null,
                1080
              )}
              alt={heroBanner.title}
              fill
              priority
              sizes="100vw"
              className="md:hidden object-cover object-top opacity-85"
            />
          </>
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#302723]/80 via-[#302723]/25 to-transparent pointer-events-none" />

        {heroBanner?.videoUrl && (
          <div className="absolute top-6 right-6 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleHeroPlay}
              aria-label={heroPaused ? "Play campaign film" : "Pause campaign film"}
              className="w-9 h-9 rounded-full bg-[#302723]/65 backdrop-blur-xs border border-[#F8F5F0]/35 text-[#F8F5F0] flex items-center justify-center hover:bg-[#302723]"
            >
              {heroPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={toggleHeroMute}
              aria-label={heroMuted ? "Unmute campaign film" : "Mute campaign film"}
              className="w-9 h-9 rounded-full bg-[#302723]/65 backdrop-blur-xs border border-[#F8F5F0]/35 text-[#F8F5F0] flex items-center justify-center hover:bg-[#302723]"
            >
              {heroMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        )}

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 lg:px-12 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 items-end gap-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-7 text-[#F8F5F0] space-y-5"
          >
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#E8DDD2]">
              {heroBanner?.eyebrow || "ATELIER EDITION · SYRN"}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-7xl font-light leading-[1.03] tracking-tight">
              {heroBanner?.title || "Intimates Shaped for Presence"}
            </h1>
            <p className="text-sm sm:text-base text-[#E8DDD2]/90 max-w-xl leading-relaxed">
              {heroBanner?.subtitle ||
                "Architectural lift, sculpted French-inspired lace, and second-skin modal engineered in up to 44 sizes."}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={heroBanner?.ctaHref || "/collections/seductress"}
                className="px-8 py-4 bg-[#F8F5F0] text-[#302723] hover:bg-[#C49B98] hover:text-white text-xs uppercase tracking-[0.22em] font-medium transition-colors"
              >
                {heroBanner?.ctaLabel || "Shop Collection"}
              </Link>
              <Link
                href={heroBanner?.secondaryHref || "/pages/about-us"}
                className="px-8 py-4 border border-[#F8F5F0]/60 text-[#F8F5F0] hover:bg-[#F8F5F0]/10 text-xs uppercase tracking-[0.22em] transition-colors"
              >
                {heroBanner?.secondaryLabel || "Discover More"}
              </Link>
            </div>
          </motion.div>

          <div className="hidden lg:flex lg:col-span-5 justify-end">
            <div className="bg-[#F8F5F0]/95 backdrop-blur-md p-6 max-w-xs border border-[#E8DDD2] shadow-xl space-y-2">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
                Precision Fit Standard
              </p>
              <p className="font-editorial text-2xl text-[#302723]">
                Up to 44 Bra Sizes
              </p>
              <p className="text-xs text-[#302723]/75 leading-relaxed">
                Bands 30–42 across cups A–G, plus tailored DD+ & DDD+ bralette proportions.
              </p>
              <Link
                href="/pages/size-guide"
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#642E3D] pt-1 hover:underline"
              >
                Explore Size Guide <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CATEGORY DISCOVERY */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
              Curated Silhouettes
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/collections/all"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] border-b border-[#302723] pb-1 hover:text-[#642E3D] hover:border-[#642E3D] self-start"
          >
            View All Styles <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {categoryShowcase.map((cat) => (
            <Link
              key={cat.slug}
              href={`/collections/${cat.slug}`}
              className="group block text-center"
            >
              <div className="relative aspect-[3/4] bg-[#E8DDD2] overflow-hidden rounded-t-full mb-3 border border-[#E8DDD2]">
                {cat.imageUrl && (
                  <Image
                    src={getOptimizedImageUrl(cat.imageUrl, null, null, 520)}
                    alt={cat.title}
                    fill
                    sizes="(max-width: 640px) 45vw, 180px"
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                  />
                )}
              </div>
              <h3 className="font-editorial text-lg text-[#302723] group-hover:text-[#642E3D] transition-colors">
                {cat.title}
              </h3>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#302723]/55">
                {cat.count} {cat.count === 1 ? "Style" : "Styles"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 3: NEW ARRIVALS CAROUSEL */}
      <section className="bg-[#FFFFFF] border-y border-[#E8DDD2] py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
                Just Landed
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
                New Arrivals
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
                aria-label="Scroll new arrivals left"
                className="w-10 h-10 border border-[#E8DDD2] hover:border-[#302723] flex items-center justify-center transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel("right")}
                aria-label="Scroll new arrivals right"
                className="w-10 h-10 border border-[#E8DDD2] hover:border-[#302723] flex items-center justify-center transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/collections/new-arrivals"
                className="hidden sm:inline-block ml-2 text-xs uppercase tracking-[0.2em] underline hover:text-[#642E3D]"
              >
                Shop New
              </Link>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {newArrivals.map((product) => (
              <div
                key={product.id}
                className="w-[68vw] sm:w-[270px] lg:w-[295px] shrink-0 snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: EDITORIAL CAMPAIGN */}
      {editorialBanner && (
        <section className="bg-[#302723] text-[#F8F5F0]">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 relative aspect-[4/3] lg:aspect-[5/4] overflow-hidden">
              <Image
                src={getOptimizedImageUrl(editorialBanner.desktopImgUrl, null, null, 1400)}
                alt={editorialBanner.title}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover object-center"
              />
            </div>
            <div className="lg:col-span-5 p-8 sm:p-12 lg:p-16 space-y-6">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#C49B98]">
                {editorialBanner.eyebrow || "EDITORIAL CAMPAIGN"}
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-light leading-tight">
                {editorialBanner.title}
              </h2>
              <p className="text-sm sm:text-base text-[#E8DDD2]/85 leading-relaxed">
                {editorialBanner.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  href={editorialBanner.ctaHref || "/collections/seductress"}
                  className="px-7 py-3.5 bg-[#F8F5F0] text-[#302723] hover:bg-[#C49B98] hover:text-white text-xs uppercase tracking-[0.2em] transition-colors"
                >
                  {editorialBanner.ctaLabel || "Explore Campaign"}
                </Link>
                {editorialBanner.videoUrl && (
                  <button
                    type="button"
                    onClick={() => setCampaignVideoOpen(editorialBanner.videoUrl)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#E8DDD2]/40 hover:border-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Play Film
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: BESTSELLERS */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
              Most Coveted
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
              Signature Bestsellers
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Icons" },
              { id: "bras", label: "Bras & Bralettes" },
              { id: "panties", label: "Panties" },
              { id: "lingerie", label: "Bodysuits & Sets" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBestsellerTab(tab.id)}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.18em] border transition-colors ${
                  bestsellerTab === tab.id
                    ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                    : "border-[#E8DDD2] bg-white hover:border-[#302723]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {filteredBestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/collections/bestsellers"
            className="inline-flex items-center gap-2 px-8 py-3.5 border border-[#302723] hover:bg-[#302723] hover:text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
          >
            Shop All Bestsellers <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* SECTION 6: SHOP BY COLLECTION */}
      <section className="bg-[#E8DDD2]/55 py-16 lg:py-24 border-y border-[#E8DDD2]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D]">
              Four Signature Worlds & Capsules
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
              Shop by Collection
            </h2>
            <p className="text-sm text-[#302723]/75">
              Every mood, sculpted in its own fabric language—from featherlight cotton to unapologetic sheer lace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCollections.slice(0, 8).map((col) => (
              <Link
                key={col.id}
                href={`/collections/${col.handle}`}
                className="group relative aspect-[3/4] overflow-hidden bg-[#302723]"
              >
                {(col.cloudinaryUrl || col.imageUrl) && (
                  <Image
                    src={getOptimizedImageUrl(col.imageUrl, col.cloudinaryUrl, null, 1200)}
                    alt={col.title}
                    fill
                    quality={90}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#302723]/85 via-[#302723]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-[#F8F5F0]">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C49B98] mb-1">
                    {col._count.products} Pieces
                  </p>
                  <h3 className="font-editorial text-2xl sm:text-3xl font-light">
                    {col.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: SHOP BY OCCASION */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
            Dressing by Moment
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
            Shop by Occasion
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {OCCASIONS.map((occ) => (
            <Link
              key={occ.slug}
              href={`/collections/${occ.slug}`}
              className="group p-6 bg-white border border-[#E8DDD2] hover:border-[#642E3D] flex flex-col justify-between min-h-[210px] transition-colors"
            >
              <span className="font-editorial italic text-3xl text-[#C49B98] group-hover:text-[#642E3D] transition-colors">
                {occ.badge}
              </span>
              <div className="space-y-1.5">
                <h3 className="font-editorial text-2xl text-[#302723]">
                  {occ.title}
                </h3>
                <p className="text-xs text-[#302723]/70 leading-relaxed">
                  {occ.caption}
                </p>
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#642E3D] pt-2">
                  Explore <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 8: MATCHING SETS */}
      <section className="bg-[#FFFFFF] border-y border-[#E8DDD2] py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
                Harmonized Pairings
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
                Matching Sets & Multi-Piece Edits
              </h2>
            </div>
            <Link
              href="/collections/sets"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] border-b border-[#302723] pb-1 hover:text-[#642E3D] self-start"
            >
              Shop All Sets <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {matchingSets.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: BRAND STORY */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 relative aspect-[4/5] bg-[#E8DDD2] overflow-hidden">
            {brandStoryBanner && (
              <Image
                src={getOptimizedImageUrl(brandStoryBanner.desktopImgUrl, null, null, 1200)}
                alt={brandStoryBanner.title}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-top"
              />
            )}
          </div>
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D]">
              {brandStoryBanner?.eyebrow || "OUR PHILOSOPHY"}
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-light leading-tight">
              {brandStoryBanner?.title || "Four Moods. Forty-Four Sizes."}
            </h2>
            <p className="text-base text-[#302723]/80 leading-relaxed">
              {brandStoryBanner?.subtitle ||
                "Founded by Sydney Sweeney, SYRN is built around the belief that lingerie should never compromise between architectural support and editorial beauty."}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E8DDD2]">
              <div className="pt-4">
                <Sparkles className="w-4 h-4 text-[#642E3D] mb-2" />
                <p className="font-editorial text-xl">44 Bra Sizes</p>
                <p className="text-xs text-[#302723]/65 mt-1">
                  Extensively fit-tested across bands 30–42 and cups A–G.
                </p>
              </div>
              <div className="pt-4">
                <HeartHandshake className="w-4 h-4 text-[#642E3D] mb-2" />
                <p className="font-editorial text-xl">Bespoke Lace</p>
                <p className="text-xs text-[#302723]/65 mt-1">
                  Custom peony lace, satin-encased slings, and 100% cotton gussets.
                </p>
              </div>
              <div className="pt-4">
                <Check className="w-4 h-4 text-[#642E3D] mb-2" />
                <p className="font-editorial text-xl">30-Day Fit Promise</p>
                <p className="text-xs text-[#302723]/65 mt-1">
                  Complimentary exchanges when you need another size.
                </p>
              </div>
            </div>
            <div className="pt-2 flex gap-4">
              <Link
                href="/pages/about-us"
                className="px-7 py-3.5 bg-[#302723] text-[#F8F5F0] hover:bg-[#642E3D] text-xs uppercase tracking-[0.2em] transition-colors"
              >
                Read Our Story
              </Link>
              <Link
                href="/pages/size-guide"
                className="px-7 py-3.5 border border-[#302723] hover:bg-[#E8DDD2]/60 text-xs uppercase tracking-[0.2em] transition-colors"
              >
                Size & Fit Guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10: NEWSLETTER */}
      <section className="bg-[#E8DDD2] py-16 lg:py-20 border-y border-[#302723]/10">
        <div className="max-w-2xl mx-auto px-6 text-center space-y-5">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D]">
            Private Atelier Dispatch
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-light">
            Join the SYRN Guest List
          </h2>
          <p className="text-sm text-[#302723]/75">
            Receive early invitations to seasonal drops, restock alerts on your size, and editorial lookbooks.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2"
          >
            <input
              id="home-newsletter-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 bg-white px-4 py-3.5 text-sm border border-[#302723]/20 focus:outline-none focus:border-[#302723]"
            />
            <button
              type="submit"
              disabled={newsletterStatus === "loading"}
              className="px-8 py-3.5 bg-[#642E3D] hover:bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
            >
              {newsletterStatus === "loading" ? "Joining..." : "Subscribe"}
            </button>
          </form>
          {newsletterMsg && (
            <p className="text-xs font-medium text-[#642E3D]">{newsletterMsg}</p>
          )}
        </div>
      </section>

      {/* SECTION 11: SOCIAL GALLERY */}
      {socialBanners.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D] mb-2">
                @SYRN · #SYRNSTYLE
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-light">
                Seen in the Campaign
              </h2>
            </div>
            <a
              href="https://instagram.com/syrn"
              target="_blank"
              rel="noreferrer"
              className="text-xs uppercase tracking-[0.2em] underline hover:text-[#642E3D]"
            >
              Follow @SYRN
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {socialBanners.slice(0, 6).map((tile) => (
              <Link
                key={tile.id}
                href={tile.ctaHref || "/collections/bestsellers"}
                className="group relative aspect-[3/4] overflow-hidden bg-[#E8DDD2]"
              >
                <Image
                  src={getOptimizedImageUrl(tile.desktopImgUrl, null, null, 1200)}
                  alt={tile.title}
                  fill
                  quality={90}
                  sizes="(max-width: 640px) 50vw, 280px"
                  className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-[#302723]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white border border-white/70 px-3 py-1.5">
                    Shop Look
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Campaign Video Modal */}
      {campaignVideoOpen && (
        <div
          className="fixed inset-0 z-[85] bg-[#302723]/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCampaignVideoOpen(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-black aspect-video"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCampaignVideoOpen(null)}
              aria-label="Close campaign video"
              className="absolute -top-10 right-0 text-white hover:text-[#C49B98] inline-flex items-center gap-1.5 text-xs uppercase tracking-widest"
            >
              Close <X className="w-4 h-4" />
            </button>
            <video
              src={campaignVideoOpen}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
