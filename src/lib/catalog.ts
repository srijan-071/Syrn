import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { compareSizes } from "./format";
import {
  CATEGORY_DEFINITIONS,
  CATEGORY_SHOWCASE_SLUGS,
  CollectionFilterParams,
  FEATURED_HOMEPAGE_HANDLES,
  MATERIAL_KEYWORDS,
  NAV_COLLECTION_HANDLES,
  OCCASION_COLLECTION_MAP,
  POPULAR_SEARCHES,
  SortOption,
} from "./catalog-constants";
import {
  staticGetActiveBanners,
  staticGetAllCollectionHandles,
  staticGetAllProductSlugs,
  staticGetAllSitePageSlugs,
  staticGetCollectionListing,
  staticGetHomepageData,
  staticGetNavCollections,
  staticGetProductBySlugOrHandle,
  staticGetSitePage,
  staticGetSiteSettings,
  staticSearchCatalog,
} from "./static-catalog";

export { CATEGORY_DEFINITIONS };
export type { CollectionFilterParams, SortOption };

const USE_STATIC = process.env.GITHUB_PAGES === "true";

export const PRODUCT_CARD_INCLUDE = {
  colorways: {
    orderBy: { position: "asc" as const },
    select: {
      id: true,
      sourceHandle: true,
      colorName: true,
      colorCode: true,
      swatchHex: true,
      swatchImageUrl: true,
      swatchCloudinaryUrl: true,
      available: true,
    },
  },
  media: {
    orderBy: { position: "asc" as const },
    select: {
      id: true,
      colorwayId: true,
      mediaType: true,
      role: true,
      url: true,
      cloudinaryUrl: true,
      cloudinaryPublicId: true,
      previewImageUrl: true,
      altText: true,
      width: true,
      height: true,
      position: true,
    },
  },
  variants: {
    orderBy: { position: "asc" as const },
    select: {
      id: true,
      colorwayId: true,
      sku: true,
      colorName: true,
      sizeName: true,
      priceCents: true,
      compareAtPriceCents: true,
      inventoryQty: true,
      available: true,
    },
  },
} satisfies Prisma.ProductInclude;

export type ProductCardRecord = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_CARD_INCLUDE;
}>;

export async function getSiteSettings() {
  if (USE_STATIC) return staticGetSiteSettings();
  const existing = await prisma.siteSettings.findUnique({ where: { id: "default" } });
  if (existing) return existing;
  return {
    id: "default",
    brandName: "SYRN",
    domain: "syrnstyle.shop",
    announcementMessages: [
      "Complimentary US shipping on orders over $75",
      "Engineered in up to 44 bra sizes — Find your bespoke fit",
      "New Season Arrivals: Comfy, Romantic, Seductress & Playful",
    ],
    freeShippingCents: 7500,
    standardShippingCents: 800,
    expressShippingCents: 2200,
    taxRateBps: 825,
    defaultSeoTitle: "SYRN — Elevated Lingerie, Bras & Loungewear | syrnstyle.shop",
    defaultSeoDescription:
      "Shop SYRN luxury intimates, 44-size engineered bras, matching sets, corsets, bodysuits, and loungewear.",
    socialLinksJson: {
      instagram: "https://instagram.com/syrn",
      tiktok: "https://tiktok.com/@syrn",
      pinterest: "https://pinterest.com/syrn",
    },
    contactEmail: "concierge@syrnstyle.shop",
    updatedAt: new Date(),
  };
}

export async function getNavCollections() {
  if (USE_STATIC) return staticGetNavCollections();
  return prisma.collection.findMany({
    where: {
      handle: { in: NAV_COLLECTION_HANDLES },
    },
    select: { handle: true, title: true, imageUrl: true },
  });
}

export async function getSitePageBySlug(slug: string) {
  if (USE_STATIC) return staticGetSitePage(slug);
  return prisma.sitePage.findUnique({
    where: { slug, isPublished: true },
  });
}

export async function getAboutPageContent() {
  if (USE_STATIC) {
    return {
      page: staticGetSitePage("about-us"),
      banners: staticGetActiveBanners(),
    };
  }
  const [page, banners] = await Promise.all([
    prisma.sitePage.findUnique({ where: { slug: "about-us" } }),
    prisma.siteBanner.findMany({ where: { isActive: true } }),
  ]);
  return { page, banners };
}

export async function getFaqPageContent() {
  if (USE_STATIC) return staticGetSitePage("faq");
  return prisma.sitePage.findUnique({ where: { slug: "faq" } });
}

export function getStaticRouteHandles() {
  return {
    collections: staticGetAllCollectionHandles(),
    products: staticGetAllProductSlugs(),
    pages: staticGetAllSitePageSlugs(),
  };
}

export async function getHomepageData() {
  if (USE_STATIC) return staticGetHomepageData();
  const [settings, banners, featuredCollections, newArrivals, bestsellers, matchingSets, categoryShowcase] =
    await Promise.all([
      getSiteSettings(),
      prisma.siteBanner.findMany({
        where: { isActive: true },
        orderBy: [{ slot: "asc" }, { position: "asc" }],
      }),
      prisma.collection.findMany({
        where: {
          handle: {
            in: FEATURED_HOMEPAGE_HANDLES,
          },
        },
        orderBy: { displayOrder: "asc" },
        include: {
          _count: { select: { products: true } },
        },
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE", isNewArrival: true },
        orderBy: { createdAt: "desc" },
        take: 12,
        include: PRODUCT_CARD_INCLUDE,
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE", isBestseller: true },
        orderBy: [{ totalStock: "desc" }, { title: "asc" }],
        take: 12,
        include: PRODUCT_CARD_INCLUDE,
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE", isSet: true },
        orderBy: { createdAt: "desc" },
        take: 8,
        include: PRODUCT_CARD_INCLUDE,
      }),
      Promise.all(
        CATEGORY_SHOWCASE_SLUGS.map(async (cat) => {
          const item = await prisma.product.findFirst({
            where: { status: "ACTIVE", category: cat },
            orderBy: { isBestseller: "desc" },
            include: {
              media: { where: { mediaType: "IMAGE" }, orderBy: { position: "asc" }, take: 1 },
            },
          });
          const count = await prisma.product.count({ where: { status: "ACTIVE", category: cat } });
          return {
            slug: cat,
            title: CATEGORY_DEFINITIONS[cat]?.title ?? cat,
            count,
            imageUrl: item?.media[0]?.cloudinaryUrl || item?.media[0]?.url || null,
          };
        })
      ),
    ]);

  // Fallback if fewer newArrivals or bestsellers marked
  const resolvedNewArrivals =
    newArrivals.length >= 6
      ? newArrivals
      : await prisma.product.findMany({
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 12,
          include: PRODUCT_CARD_INCLUDE,
        });

  const resolvedBestsellers =
    bestsellers.length >= 6
      ? bestsellers
      : await prisma.product.findMany({
          where: { status: "ACTIVE" },
          orderBy: { totalStock: "desc" },
          take: 12,
          include: PRODUCT_CARD_INCLUDE,
        });

  return {
    settings,
    banners,
    featuredCollections,
    newArrivals: resolvedNewArrivals,
    bestsellers: resolvedBestsellers,
    matchingSets,
    categoryShowcase,
  };
}

export async function getCollectionListing(handle: string, filters: CollectionFilterParams = {}) {
  if (USE_STATIC) return staticGetCollectionListing(handle, filters);
  const normalized = handle.toLowerCase();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 24));

  // Find DB collection record if present
  const dbCollection = await prisma.collection.findUnique({
    where: { handle: normalized },
    include: { _count: { select: { products: true } } },
  });

  const categoryDef = CATEGORY_DEFINITIONS[normalized];
  const occasionDef = OCCASION_COLLECTION_MAP[normalized];

  // Build base product filter
  const whereClauses: Prisma.ProductWhereInput[] = [{ status: "ACTIVE" }];

  if (dbCollection && dbCollection._count.products > 0) {
    whereClauses.push({
      collections: { some: { collectionId: dbCollection.id } },
    });
  } else if (occasionDef) {
    whereClauses.push({
      OR: [
        { collections: { some: { collection: { handle: { in: occasionDef.collections } } } } },
        { tags: { hasSome: occasionDef.tagMatch } },
      ],
    });
  } else if (dbCollection) {
    whereClauses.push({
      collections: { some: { collectionId: dbCollection.id } },
    });
  } else if (categoryDef?.categories?.length) {
    whereClauses.push({ category: { in: categoryDef.categories } });
  } else if (normalized === "new-arrivals") {
    whereClauses.push({ isNewArrival: true });
  } else if (normalized === "bestsellers") {
    whereClauses.push({ isBestseller: true });
  } else if (normalized !== "all") {
    // Unknown handle — return null so page can 404 cleanly
    return null;
  }

  // User-selected filters
  if (filters.categories?.length) {
    whereClauses.push({ category: { in: filters.categories } });
  }
  if (filters.materials?.length) {
    whereClauses.push({
      OR: filters.materials.map((mat) => ({
        fabricComposition: { contains: mat, mode: "insensitive" as const },
      })),
    });
  }
  if (filters.minPriceCents !== undefined) {
    whereClauses.push({ basePriceCents: { gte: filters.minPriceCents } });
  }
  if (filters.maxPriceCents !== undefined) {
    whereClauses.push({ basePriceCents: { lte: filters.maxPriceCents } });
  }
  if (filters.inStockOnly) {
    whereClauses.push({ totalStock: { gt: 0 } });
  }
  if (filters.colors?.length || filters.sizes?.length) {
    whereClauses.push({
      variants: {
        some: {
          ...(filters.colors?.length ? { colorName: { in: filters.colors } } : {}),
          ...(filters.sizes?.length ? { sizeName: { in: filters.sizes } } : {}),
          ...(filters.inStockOnly ? { available: true } : {}),
        },
      },
    });
  }

  const baseWhere: Prisma.ProductWhereInput = { AND: whereClauses };

  // Compute facets from matching collection baseline (without size/color narrowing so users can switch)
  const facetBaseWhere: Prisma.ProductWhereInput = { AND: whereClauses.slice(0, dbCollection || occasionDef || categoryDef || normalized !== "all" ? 2 : 1) };
  const facetProducts = await prisma.product.findMany({
    where: facetBaseWhere,
    select: {
      category: true,
      fabricComposition: true,
      basePriceCents: true,
      colorways: { select: { colorName: true, swatchHex: true } },
      variants: { select: { sizeName: true } },
    },
  });

  const colorMap = new Map<string, string | null>();
  const sizeSet = new Set<string>();
  const categorySet = new Set<string>();
  const materialSet = new Set<string>();
  let minPrice = Infinity;
  let maxPrice = 0;

  // Keywords imported cleanly from catalog-constants

  for (const fp of facetProducts) {
    categorySet.add(fp.category);
    if (fp.basePriceCents < minPrice) minPrice = fp.basePriceCents;
    if (fp.basePriceCents > maxPrice) maxPrice = fp.basePriceCents;
    for (const c of fp.colorways) {
      if (!colorMap.has(c.colorName)) colorMap.set(c.colorName, c.swatchHex);
    }
    for (const v of fp.variants) {
      sizeSet.add(v.sizeName);
    }
    if (fp.fabricComposition) {
      for (const mk of MATERIAL_KEYWORDS) {
        if (fp.fabricComposition.toLowerCase().includes(mk.toLowerCase())) {
          materialSet.add(mk);
        }
      }
    }
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ isBestseller: "desc" }, { title: "asc" }];
  if (filters.sort === "newest") orderBy = [{ isNewArrival: "desc" }, { createdAt: "desc" }];
  else if (filters.sort === "bestselling") orderBy = [{ isBestseller: "desc" }, { totalStock: "desc" }];
  else if (filters.sort === "price-asc") orderBy = [{ basePriceCents: "asc" }];
  else if (filters.sort === "price-desc") orderBy = [{ basePriceCents: "desc" }];

  const [totalCount, products] = await Promise.all([
    prisma.product.count({ where: baseWhere }),
    prisma.product.findMany({
      where: baseWhere,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: PRODUCT_CARD_INCLUDE,
    }),
  ]);

  const title = dbCollection?.title || occasionDef?.title || categoryDef?.title || "Collection";
  const description =
    dbCollection?.description ||
    occasionDef?.description ||
    categoryDef?.description ||
    `Explore ${title} from SYRN.`;

  return {
    collection: {
      handle: normalized,
      title,
      description,
      bannerUrl: dbCollection?.cloudinaryUrl || dbCollection?.imageUrl || null,
      seoTitle: (dbCollection?.seoTitle || title).replace(/\s*[|–-]\s*SYRN$/i, "").trim(),
      seoDescription: dbCollection?.seoDescription || description,
    },
    products,
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    facets: {
      colors: Array.from(colorMap.entries())
        .map(([name, hex]) => ({ name, hex }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      sizes: Array.from(sizeSet).sort(compareSizes),
      categories: Array.from(categorySet).sort(),
      materials: Array.from(materialSet).sort(),
      priceRange: {
        minCents: Number.isFinite(minPrice) ? minPrice : 0,
        maxCents: maxPrice || 20000,
      },
    },
  };
}

export async function getProductBySlugOrHandle(slugOrHandle: string) {
  if (USE_STATIC) return staticGetProductBySlugOrHandle(slugOrHandle);
  let product = await prisma.product.findUnique({
    where: { slug: slugOrHandle },
    include: {
      colorways: { orderBy: { position: "asc" } },
      variants: { orderBy: { position: "asc" } },
      media: { orderBy: { position: "asc" } },
      collections: { include: { collection: true } },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: 25,
      },
      relatedFrom: {
        orderBy: { position: "asc" },
        include: {
          relatedProduct: { include: PRODUCT_CARD_INCLUDE },
        },
      },
    },
  });

  let selectedColorwayId: string | null = null;

  if (!product) {
    const colorway = await prisma.productColorway.findUnique({
      where: { sourceHandle: slugOrHandle },
      select: { id: true, productId: true },
    });
    if (colorway) {
      selectedColorwayId = colorway.id;
      product = await prisma.product.findUnique({
        where: { id: colorway.productId },
        include: {
          colorways: { orderBy: { position: "asc" } },
          variants: { orderBy: { position: "asc" } },
          media: { orderBy: { position: "asc" } },
          collections: { include: { collection: true } },
          reviews: {
            where: { isApproved: true },
            orderBy: { createdAt: "desc" },
            take: 25,
          },
          relatedFrom: {
            orderBy: { position: "asc" },
            include: {
              relatedProduct: { include: PRODUCT_CARD_INCLUDE },
            },
          },
        },
      });
    }
  }

  if (!product) return null;

  // Fetch complementary / matching items if explicit relations are sparse
  let relatedProducts = product.relatedFrom.map((r) => ({
    relationType: r.relationType,
    product: r.relatedProduct,
  }));

  if (relatedProducts.length < 4) {
    const fallbackRelated = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        id: { notIn: [product.id, ...relatedProducts.map((r) => r.product.id)] },
        OR: [
          ...(product.eyebrowAesthetic ? [{ eyebrowAesthetic: product.eyebrowAesthetic }] : []),
          { category: product.category === "bras" ? "panties" : product.category === "panties" ? "bras" : product.category },
        ],
      },
      take: 8 - relatedProducts.length,
      orderBy: { isBestseller: "desc" },
      include: PRODUCT_CARD_INCLUDE,
    });
    relatedProducts = [
      ...relatedProducts,
      ...fallbackRelated.map((p) => ({ relationType: "COMPLETE_THE_LOOK" as const, product: p })),
    ];
  }

  return {
    product,
    initialColorwayId: selectedColorwayId || product.colorways[0]?.id || null,
    relatedProducts,
  };
}

export async function searchCatalog(query: string, limit = 16) {
  if (USE_STATIC) return staticSearchCatalog(query, limit);
  const q = query.trim();
  const popularSearches = POPULAR_SEARCHES;
  if (!q) {
    return {
      products: [],
      collections: [],
      popularSearches,
    };
  }

  const [products, collections] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: "ACTIVE",
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { productType: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
          { styleNumber: { contains: q, mode: "insensitive" } },
          { eyebrowAesthetic: { contains: q, mode: "insensitive" } },
          { tags: { has: q } },
          {
            variants: {
              some: {
                OR: [
                  { sku: { contains: q, mode: "insensitive" } },
                  { colorName: { contains: q, mode: "insensitive" } },
                ],
              },
            },
          },
        ],
      },
      take: limit,
      orderBy: [{ isBestseller: "desc" }, { title: "asc" }],
      include: PRODUCT_CARD_INCLUDE,
    }),
    prisma.collection.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { handle: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 6,
    }),
  ]);

  return { products, collections, popularSearches };
}
