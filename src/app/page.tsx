import { Metadata } from "next";
import { getHomepageData } from "@/lib/catalog";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SYRN — Luxury Lingerie, Engineered Bras & Loungewear | syrnstyle.shop",
  description:
    "Explore SYRN luxury intimates in up to 44 bra sizes. Discover New Arrivals, Bestsellers, Matching Sets, Corsets, Bodysuits & Loungewear.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const data = await getHomepageData();

  return (
    <HomeClient
      banners={data.banners}
      featuredCollections={data.featuredCollections}
      newArrivals={data.newArrivals}
      bestsellers={data.bestsellers}
      matchingSets={data.matchingSets}
      categoryShowcase={data.categoryShowcase}
    />
  );
}
