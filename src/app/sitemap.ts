import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://syrnstyle.shop").replace(/\/$/, "");

  const [collections, products] = await Promise.all([
    prisma.collection.findMany({ select: { handle: true, updatedAt: true } }),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const staticPaths = [
    "",
    "/collections/all",
    "/collections/new-arrivals",
    "/collections/bestsellers",
    "/collections/bras",
    "/collections/bralettes",
    "/collections/panties",
    "/collections/lingerie",
    "/collections/corsets",
    "/collections/bodysuits",
    "/collections/lounge-sleep",
    "/collections/sets",
    "/collections/accessories",
    "/pages/about-us",
    "/pages/size-guide",
    "/pages/contact",
    "/pages/faq",
    "/pages/shipping-policy",
    "/pages/returns",
    "/pages/privacy-policy",
    "/pages/terms",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${baseUrl}${p || "/"}`,
    lastModified: new Date(),
    changeFrequency: p === "" ? "daily" : "weekly",
    priority: p === "" ? 1.0 : 0.8,
  }));

  for (const c of collections) {
    entries.push({
      url: `${baseUrl}/collections/${c.handle}`,
      lastModified: c.updatedAt,
      changeFrequency: "daily",
      priority: 0.85,
    });
  }

  for (const p of products) {
    entries.push({
      url: `${baseUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily",
      priority: 0.9,
    });
  }

  return entries;
}
