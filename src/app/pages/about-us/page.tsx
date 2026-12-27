import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getOptimizedImageUrl } from "@/lib/media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About SYRN — Craftsmanship, Fit & Philosophy",
  description:
    "Founded by Sydney Sweeney, SYRN unites architectural 44-size lingerie engineering with four expressive moods: Comfy, Romantic, Seductress, and Playful.",
  alternates: { canonical: "/pages/about-us" },
};

export default async function AboutPage() {
  const [page, banners] = await Promise.all([
    prisma.sitePage.findUnique({ where: { slug: "about-us" } }),
    prisma.siteBanner.findMany({ where: { isActive: true } }),
  ]);

  const contentJson = (page?.contentJson || {}) as { images?: string[] };
  const heroImg =
    contentJson.images?.[0] ||
    banners.find((b) => b.slot === "BRAND_STORY")?.desktopImgUrl ||
    banners[0]?.desktopImgUrl;
  const secondaryImg =
    contentJson.images?.[1] ||
    banners.find((b) => b.slot === "EDITORIAL_CAMPAIGN")?.desktopImgUrl;

  return (
    <div className="bg-[#F8F5F0] text-[#302723]">
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D]">
            Our World · Founded by Sydney Sweeney
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-light leading-tight">
            {page?.title || "Four Moods. Forty-Four Sizes."}
          </h1>
          <p className="text-base text-[#302723]/80 leading-relaxed">
            SYRN was created to bridge high-fashion editorial fantasy with technical lingerie
            engineering. Every silhouette is wear-tested across 44 bra sizes (30A to 42DDD/F) and
            extended DD+/DDD+ bralette proportions so support never compromises beauty.
          </p>
          <p className="text-base text-[#302723]/80 leading-relaxed">
            Whether you dress for quiet second-skin comfort in Comfy, luminous heirloom lace in
            Romantic, sheer sculpted drama in Seductress, or spirited prints in Playful—every piece
            honors your natural form.
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/collections/all"
              className="px-7 py-3.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Explore the Catalog
            </Link>
            <Link
              href="/pages/size-guide"
              className="px-7 py-3.5 border border-[#302723] text-xs uppercase tracking-[0.2em]"
            >
              Size & Fit Architecture
            </Link>
          </div>
        </div>
        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          {heroImg && (
            <div className="relative aspect-[3/4] bg-[#E8DDD2] overflow-hidden">
              <Image
                src={getOptimizedImageUrl(heroImg, null, null, 900)}
                alt="SYRN Atelier Campaign"
                fill
                sizes="40vw"
                className="object-cover object-top"
              />
            </div>
          )}
          {secondaryImg && (
            <div className="relative aspect-[3/4] bg-[#E8DDD2] overflow-hidden mt-8">
              <Image
                src={getOptimizedImageUrl(secondaryImg, null, null, 900)}
                alt="SYRN Lace Craftsmanship"
                fill
                sizes="40vw"
                className="object-cover object-top"
              />
            </div>
          )}
        </div>
      </section>

      <section className="bg-[#302723] text-[#F8F5F0] py-16">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { name: "Seductress", desc: "Sheer sculpted tulle, peony lace, and satin slings.", href: "/collections/seductress" },
            { name: "Romantic", desc: "Delicate scalloped trims, soft pastels, and bridal whites.", href: "/collections/romantic" },
            { name: "Comfy", desc: "Breathable modal, ribbed knits, and relaxed lounge.", href: "/collections/comfy" },
            { name: "Playful", desc: "Spirited prints, satin bows, and expressive separates.", href: "/collections/playful" },
          ].map((world) => (
            <Link
              key={world.name}
              href={world.href}
              className="p-6 border border-[#F8F5F0]/20 hover:border-[#C49B98] transition-colors space-y-2"
            >
              <p className="font-editorial text-3xl text-[#C49B98]">{world.name}</p>
              <p className="text-sm text-[#E8DDD2]/80">{world.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
