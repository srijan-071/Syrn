import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { compareSizes } from "./format";

export type SortOption = "newest" | "bestselling" | "price-asc" | "price-desc" | "featured";

export interface CollectionFilterParams {
  sizes?: string[];
  colors?: string[];
  materials?: string[];
  categories?: string[];
  minPriceCents?: number;
  maxPriceCents?: number;
  inStockOnly?: boolean;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

const OCCASION_COLLECTION_MAP: Record<string, { title: string; description: string; tagMatch: string[]; collections: string[] }> = {
  "everyday-comfort": {
    title: "Everyday Comfort",
    description: "Second-skin modal, brushed cotton, and supportive unlined silhouettes engineered for effortless daily wear.",
    tagMatch: ["Comfy", "Everyday", "Lounge", "Signature Comfy"],
    collections: ["comfy", "everyday-bras", "all-nudes"],
  },
  "date-night": {
    title: "Date Night",
    description: "Sculpting sheer tulle, delicate floral lace, and provocative cutouts crafted for unforgettable evenings.",
    tagMatch: ["Seductress", "Date Night", "Romantic", "Diamonds"],
    collections: ["date-night", "seductress", "going-out"],
  },
  "bridal": {
    title: "Bridal",
    description: "Luminous ivory silks, heirloom-inspired lace, and delicate tulle essentials for every bridal moment.",
    tagMatch: ["Bridal", "Ivory", "Pillow Fight"],
    collections: ["bridal-edit"],
  },
  "special-gifts": {
    title: "Special Gifts",
    description: "Curated multi-piece lingerie sets, signature gift bags, and keepsake silhouettes ready to wrap.",
    tagMatch: ["Gift", "Set"],
    collections: ["gift-shop", "gifts-bundles", "gifts-romantic", "gifts-seductress", "gifts-lounge"],
  },
  "weekend-lounge": {
    title: "Weekend Lounge",
    description: "Relaxed ribbed knits, plush loungewear, and ultra-soft sleep sets designed for slow mornings.",
    tagMatch: ["Comfy", "Sleep", "Lounge", "Hibernation Nation"],
    collections: ["comfy", "hibernation-nation", "come-home-to-me", "knit-boxers"],
  },
};

export const CATEGORY_DEFINITIONS: Record<string, { title: string; description: string; categories?: string[]; productTypes?: string[] }> = {
  "all": {
    title: "Shop All",
    description: "Explore the complete SYRN collection—from 44-size engineered bras and sheer lace bodysuits to signature loungewear.",
  },
  "new-arrivals": {
    title: "New Arrivals",
    description: "The latest silhouettes, seasonal colorways, and limited-edition capsules fresh from the SYRN atelier.",
  },
  "bestsellers": {
    title: "Bestsellers",
    description: "Signature SYRN icons most loved for second-skin comfort, architectural lift, and intricate lace detailing.",
  },
  "bras": {
    title: "Bras",
    description: "Precision-engineered bras offered across up to 44 band-and-cup sizes, uniting sculpted support with weightless beauty.",
    categories: ["bras"],
  },
  "bralettes": {
    title: "Bralettes",
    description: "Wire-free lace, mesh, and modal bralettes with tailored DD+ and DDD+ proportions for natural lift.",
    categories: ["bralettes"],
  },
  "panties": {
    title: "Panties",
    description: "Featherlight thongs, cheeky hipsters, bikinis, and high-waisted briefs crafted with 100% cotton gussets.",
    categories: ["panties"],
  },
  "lingerie": {
    title: "Lingerie",
    description: "Romantic slips, sheer skirts, garter belts, and artisanal intimate separates designed to layer or stand alone.",
    categories: ["lingerie", "bras", "bralettes", "panties", "corsets", "bodysuits"],
  },
  "corsets": {
    title: "Corsets & Basques",
    description: "Boneless and structured corsets, bustiers, and basques tailored to contour the waist and frame the décolletage.",
    categories: ["corsets"],
  },
  "bodysuits": {
    title: "Bodysuits",
    description: "Statement halter, plunge, and sheer-lace bodysuits made to transition effortlessly from boudoir to evening.",
    categories: ["bodysuits"],
  },
  "lounge-sleep": {
    title: "Lounge & Sleep",
    description: "Soft-touch loungewear, boyfriend tees, knit boxers, and relaxed sleep silhouettes for effortless comfort.",
    categories: ["lounge-sleep"],
  },
  "sets": {
    title: "Matching Sets",
    description: "Harmonized two-, three-, and four-piece lingerie and loungewear sets paired by silhouette and shade.",
    categories: ["sets"],
  },
  "accessories": {
    title: "Accessories",
    description: "Garter belts, hosiery, satin eye masks, gift bags, and finishing accents designed to complete the look.",
    categories: ["accessories"],
  },
};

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

export async function getHomepageData() {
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
            in: ["seductress", "romantic", "comfy", "playful", "bridal-edit", "all-nudes", "corsets-bodysuits", "my-first-rodeo"],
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
        ["bras", "bralettes", "panties", "sets", "corsets", "bodysuits", "lounge-sleep", "accessories"].map(async (cat) => {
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

  const MATERIAL_KEYWORDS = ["Lace", "Polyamide", "Cotton", "Modal", "Satin", "Silk", "Tulle", "Mesh", "Elastane", "Nylon", "Polyester"];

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
  const q = query.trim();
  const popularSearches = ["Plunge Bra", "Lace Bodysuit", "Corset", "Seductress Set", "Thong", "Bralette", "Silk", "After Dark"];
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
