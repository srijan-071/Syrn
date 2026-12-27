import fs from "fs";
import path from "path";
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
} from "./catalog-constants";

interface RawColorway {
  sourceShopifyId: string;
  sourceHandle: string;
  sourceTitle: string;
  colorName: string;
  colorCode: string | null;
  swatchHex: string | null;
  swatchImageUrl: string | null;
  available: boolean;
  position: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

interface RawVariant {
  sourceVariantId: string;
  sourceHandle: string;
  sku: string;
  barcode?: string | null;
  title: string;
  colorName: string;
  sizeName: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  inventoryQty: number;
  available: boolean;
  position: number;
  imageUrl: string | null;
}

interface RawMedia {
  sourceMediaId?: string | null;
  sourceHandle: string;
  colorName: string;
  mediaType: "IMAGE" | "VIDEO";
  role: string;
  url: string;
  previewImageUrl: string | null;
  videoSourcesJson?: unknown;
  altText: string | null;
  width: number | null;
  height: number | null;
  position: number;
}

interface RawProduct {
  slug: string;
  sourceGroupKey: string;
  styleNumber: string | null;
  title: string;
  subtitle: string | null;
  description: string;
  descriptionHtml: string | null;
  productType: string;
  category: string;
  vendor: string;
  tags: string[];
  eyebrowAesthetic: string | null;
  eyebrowCollection: string | null;
  occasionTags: string[];
  fabricComposition: string | null;
  careInstructions: string | null;
  fitNotes: string | null;
  detailsJson: unknown;
  specificationsJson: unknown;
  sizeGuideType: string;
  isSet: boolean;
  basePriceCents: number;
  compareAtPriceCents: number | null;
  isBestseller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  totalStock: number;
  collectionHandles: { handle: string; position: number }[];
  colorways: RawColorway[];
  variants: RawVariant[];
  media: RawMedia[];
}

interface RawCollection {
  handle: string;
  sourceShopifyId: string | null;
  title: string;
  description: string | null;
  descriptionHtml: string | null;
  imageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  collectionGroup: string;
  isFeatured: boolean;
  displayOrder: number;
}

interface RawCatalogBundle {
  sourceStats: Record<string, number>;
  collections: RawCollection[];
  products: RawProduct[];
  relations: { fromSlug: string; toSlug: string; type: string }[];
}

interface RawSiteContent {
  banners: Array<{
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
  }>;
  pages: Record<
    string,
    {
      title?: string;
      seoTitle?: string;
      seoDescription?: string;
      contentHtml?: string;
      images?: string[];
      categories?: Record<string, { question: string; answer: string }[]>;
    }
  >;
}

interface CachedStaticStore {
  products: ReturnType<typeof buildNormalizedProduct>[];
  productBySlug: Map<string, ReturnType<typeof buildNormalizedProduct>>;
  productByColorwayHandle: Map<
    string,
    { product: ReturnType<typeof buildNormalizedProduct>; colorwayId: string }
  >;
  collections: Array<
    RawCollection & {
      id: string;
      cloudinaryUrl: string | null;
      _count: { products: number };
    }
  >;
  collectionByHandle: Map<
    string,
    RawCollection & {
      id: string;
      cloudinaryUrl: string | null;
      _count: { products: number };
    }
  >;
  relationsByFromSlug: Map<string, { toSlug: string; type: string }[]>;
  banners: Array<RawSiteContent["banners"][number] & { id: string; isActive: boolean }>;
  pages: RawSiteContent["pages"];
  migrationReport: Record<string, unknown> | null;
}

let cachedStore: CachedStaticStore | null = null;

function buildNormalizedProduct(
  raw: RawProduct,
  collectionByHandle: Map<
    string,
    RawCollection & { id: string; cloudinaryUrl: string | null; _count: { products: number } }
  >
) {
  const id = `prod_${raw.slug}`;
  const cwHandleToId = new Map<string, string>();
  const colorways = [...raw.colorways]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((cw, idx) => {
      const cwId = `${id}:cw:${cw.sourceHandle}`;
      cwHandleToId.set(cw.sourceHandle, cwId);
      return {
        id: cwId,
        sourceHandle: cw.sourceHandle,
        colorName: cw.colorName,
        colorCode: cw.colorCode,
        swatchHex: cw.swatchHex,
        swatchImageUrl: cw.swatchImageUrl,
        swatchCloudinaryUrl: null as string | null,
        available: Boolean(cw.available),
        position: cw.position ?? idx,
      };
    });

  const variants = [...raw.variants]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((v, idx) => ({
      id: `${id}:v:${v.sku || v.sourceVariantId || idx}`,
      colorwayId: cwHandleToId.get(v.sourceHandle) || colorways[0]?.id || "",
      sku: v.sku,
      colorName: v.colorName,
      sizeName: v.sizeName,
      priceCents: v.priceCents,
      compareAtPriceCents: v.compareAtPriceCents,
      inventoryQty: v.inventoryQty,
      available: Boolean(v.available),
      imageUrl: v.imageUrl,
      cloudinaryUrl: null as string | null,
    }));

  const media = [...raw.media]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((m, idx) => ({
      id: `${id}:m:${idx}`,
      colorwayId: cwHandleToId.get(m.sourceHandle) || null,
      mediaType: (m.mediaType || "IMAGE") as "IMAGE" | "VIDEO",
      role: m.role || "GALLERY",
      url: m.url,
      cloudinaryUrl: null as string | null,
      cloudinaryPublicId: null as string | null,
      previewImageUrl: m.previewImageUrl,
      videoSourcesJson: m.videoSourcesJson ?? null,
      altText: m.altText,
      width: m.width,
      height: m.height,
      position: m.position ?? idx,
    }));

  const collections = (raw.collectionHandles || [])
    .map((ch) => {
      const col = collectionByHandle.get(ch.handle.toLowerCase());
      if (!col) return null;
      return {
        collectionId: col.id,
        collection: { handle: col.handle, title: col.title },
      };
    })
    .filter((x): x is { collectionId: string; collection: { handle: string; title: string } } => Boolean(x));

  return {
    id,
    slug: raw.slug,
    styleNumber: raw.styleNumber,
    title: raw.title,
    subtitle: raw.subtitle,
    description: raw.description,
    descriptionHtml: raw.descriptionHtml,
    productType: raw.productType,
    category: raw.category,
    tags: raw.tags || [],
    eyebrowAesthetic: raw.eyebrowAesthetic,
    fabricComposition: raw.fabricComposition,
    careInstructions: raw.careInstructions,
    fitNotes: raw.fitNotes,
    detailsJson: raw.detailsJson,
    specificationsJson: raw.specificationsJson,
    sizeGuideType: raw.sizeGuideType,
    isSet: Boolean(raw.isSet),
    basePriceCents: raw.basePriceCents,
    compareAtPriceCents: raw.compareAtPriceCents,
    isBestseller: Boolean(raw.isBestseller),
    isNewArrival: Boolean(raw.isNewArrival),
    seoTitle: raw.seoTitle,
    seoDescription: raw.seoDescription,
    totalStock: raw.totalStock,
    avgRating: 0,
    reviewCount: 0,
    colorways,
    variants,
    media,
    collections,
    reviews: [] as Array<{
      id: string;
      authorName: string;
      rating: number;
      title: string | null;
      body: string;
      fitFeedback: string;
      verifiedPurchase: boolean;
      createdAt: string;
    }>,
  };
}

function getStaticStore(): CachedStaticStore {
  if (cachedStore) return cachedStore;

  const baseDir = path.join(process.cwd(), "data", "migration");
  const catalogRaw = JSON.parse(
    fs.readFileSync(path.join(baseDir, "catalog.json"), "utf-8")
  ) as RawCatalogBundle;
  const siteContent = JSON.parse(
    fs.readFileSync(path.join(baseDir, "site-content.json"), "utf-8")
  ) as RawSiteContent;

  let migrationReport: Record<string, unknown> | null = null;
  const reportPath = path.join(baseDir, "migration-report.json");
  if (fs.existsSync(reportPath)) {
    migrationReport = JSON.parse(fs.readFileSync(reportPath, "utf-8")) as Record<string, unknown>;
  }

  const colCountMap = new Map<string, number>();
  for (const p of catalogRaw.products) {
    const seenHandles = new Set<string>();
    for (const ch of p.collectionHandles || []) {
      const h = ch.handle.toLowerCase();
      if (!seenHandles.has(h)) {
        seenHandles.add(h);
        colCountMap.set(h, (colCountMap.get(h) || 0) + 1);
      }
    }
  }

  const collections = catalogRaw.collections
    .map((c) => ({
      ...c,
      id: `col_${c.handle.toLowerCase()}`,
      cloudinaryUrl: null as string | null,
      _count: { products: colCountMap.get(c.handle.toLowerCase()) || 0 },
    }))
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const collectionByHandle = new Map(collections.map((c) => [c.handle.toLowerCase(), c]));
  const products = catalogRaw.products.map((raw) =>
    buildNormalizedProduct(raw, collectionByHandle)
  );
  const productBySlug = new Map(products.map((p) => [p.slug, p]));
  const productByColorwayHandle = new Map<
    string,
    { product: ReturnType<typeof buildNormalizedProduct>; colorwayId: string }
  >();
  for (const p of products) {
    for (const cw of p.colorways) {
      productByColorwayHandle.set(cw.sourceHandle, { product: p, colorwayId: cw.id });
    }
  }

  const relationsByFromSlug = new Map<string, { toSlug: string; type: string }[]>();
  for (const r of catalogRaw.relations || []) {
    const arr = relationsByFromSlug.get(r.fromSlug) || [];
    arr.push({ toSlug: r.toSlug, type: r.type });
    relationsByFromSlug.set(r.fromSlug, arr);
  }

  const banners = (siteContent.banners || []).map((b, idx) => ({
    ...b,
    id: `banner_${idx}`,
    isActive: true,
  }));

  cachedStore = {
    products,
    productBySlug,
    productByColorwayHandle,
    collections,
    collectionByHandle,
    relationsByFromSlug,
    banners,
    pages: siteContent.pages || {},
    migrationReport,
  };
  return cachedStore;
}

function toCardShape(p: ReturnType<typeof buildNormalizedProduct>) {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    eyebrowAesthetic: p.eyebrowAesthetic,
    basePriceCents: p.basePriceCents,
    compareAtPriceCents: p.compareAtPriceCents,
    isBestseller: p.isBestseller,
    isNewArrival: p.isNewArrival,
    colorways: p.colorways,
    media: p.media,
    variants: p.variants,
  };
}

export function staticGetSiteSettings() {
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
    updatedAt: new Date("2026-12-26T00:00:00Z"),
  };
}

export function staticGetNavCollections() {
  const store = getStaticStore();
  return store.collections
    .filter((c) => NAV_COLLECTION_HANDLES.includes(c.handle.toLowerCase()))
    .map((c) => ({
      handle: c.handle,
      title: c.title,
      imageUrl: c.imageUrl,
    }));
}

export function staticGetHomepageData() {
  const store = getStaticStore();
  const settings = staticGetSiteSettings();

  const banners = [...store.banners].sort((a, b) => {
    const slotCmp = a.slot.localeCompare(b.slot);
    return slotCmp !== 0 ? slotCmp : a.position - b.position;
  });

  const featuredCollections = store.collections.filter((c) =>
    FEATURED_HOMEPAGE_HANDLES.includes(c.handle.toLowerCase())
  );

  const newMarked = store.products.filter((p) => p.isNewArrival);
  const newArrivals = (newMarked.length >= 6 ? newMarked : store.products).slice(0, 12).map(toCardShape);

  const bestMarked = [...store.products]
    .filter((p) => p.isBestseller)
    .sort((a, b) => b.totalStock - a.totalStock || a.title.localeCompare(b.title));
  const bestsellers = (bestMarked.length >= 6
    ? bestMarked
    : [...store.products].sort((a, b) => b.totalStock - a.totalStock)
  )
    .slice(0, 12)
    .map(toCardShape);

  const matchingSets = store.products
    .filter((p) => p.isSet)
    .slice(0, 8)
    .map(toCardShape);

  const categoryShowcase = CATEGORY_SHOWCASE_SLUGS.map((cat) => {
    const matching = store.products.filter((p) => p.category === cat);
    const top = [...matching].sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller))[0];
    const firstImg = top?.media.find((m) => m.mediaType === "IMAGE");
    return {
      slug: cat,
      title: CATEGORY_DEFINITIONS[cat]?.title ?? cat,
      count: matching.length,
      imageUrl: firstImg?.url || null,
    };
  });

  return {
    settings,
    banners,
    featuredCollections,
    newArrivals,
    bestsellers,
    matchingSets,
    categoryShowcase,
  };
}

export function staticGetCollectionListing(handle: string, filters: CollectionFilterParams = {}) {
  const store = getStaticStore();
  const normalized = handle.toLowerCase();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 24));

  const dbCollection = store.collectionByHandle.get(normalized);
  const categoryDef = CATEGORY_DEFINITIONS[normalized];
  const occasionDef = OCCASION_COLLECTION_MAP[normalized];

  let baseline: typeof store.products;
  if (dbCollection && dbCollection._count.products > 0) {
    baseline = store.products.filter((p) =>
      p.collections.some((c) => c.collectionId === dbCollection.id)
    );
  } else if (occasionDef) {
    baseline = store.products.filter(
      (p) =>
        p.collections.some((c) => occasionDef.collections.includes(c.collection.handle.toLowerCase())) ||
        p.tags.some((t) => occasionDef.tagMatch.includes(t))
    );
  } else if (dbCollection) {
    baseline = store.products.filter((p) =>
      p.collections.some((c) => c.collectionId === dbCollection.id)
    );
  } else if (categoryDef?.categories?.length) {
    baseline = store.products.filter((p) => categoryDef.categories!.includes(p.category));
  } else if (normalized === "new-arrivals") {
    baseline = store.products.filter((p) => p.isNewArrival);
  } else if (normalized === "bestsellers") {
    baseline = store.products.filter((p) => p.isBestseller);
  } else if (normalized === "all") {
    baseline = store.products;
  } else {
    return null;
  }

  const colorMap = new Map<string, string | null>();
  const sizeSet = new Set<string>();
  const categorySet = new Set<string>();
  const materialSet = new Set<string>();
  let minFacetPrice = Infinity;
  let maxFacetPrice = 0;

  for (const fp of baseline) {
    categorySet.add(fp.category);
    if (fp.basePriceCents < minFacetPrice) minFacetPrice = fp.basePriceCents;
    if (fp.basePriceCents > maxFacetPrice) maxFacetPrice = fp.basePriceCents;
    for (const c of fp.colorways) {
      if (!colorMap.has(c.colorName)) colorMap.set(c.colorName, c.swatchHex);
    }
    for (const v of fp.variants) {
      sizeSet.add(v.sizeName);
    }
    if (fp.fabricComposition) {
      const fabLower = fp.fabricComposition.toLowerCase();
      for (const mk of MATERIAL_KEYWORDS) {
        if (fabLower.includes(mk.toLowerCase())) materialSet.add(mk);
      }
    }
  }

  let filtered = baseline.filter((p) => {
    if (filters.categories?.length && !filters.categories.includes(p.category)) return false;
    if (filters.materials?.length) {
      const fab = (p.fabricComposition || "").toLowerCase();
      if (!filters.materials.some((m) => fab.includes(m.toLowerCase()))) return false;
    }
    if (filters.minPriceCents !== undefined && p.basePriceCents < filters.minPriceCents) return false;
    if (filters.maxPriceCents !== undefined && p.basePriceCents > filters.maxPriceCents) return false;
    if (filters.inStockOnly && p.totalStock <= 0) return false;
    if (filters.colors?.length || filters.sizes?.length) {
      const hasVariant = p.variants.some(
        (v) =>
          (!filters.colors?.length || filters.colors.includes(v.colorName)) &&
          (!filters.sizes?.length || filters.sizes.includes(v.sizeName)) &&
          (!filters.inStockOnly || v.available)
      );
      if (!hasVariant) return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (filters.sort === "newest") {
      return Number(b.isNewArrival) - Number(a.isNewArrival) || a.title.localeCompare(b.title);
    }
    if (filters.sort === "price-asc") return a.basePriceCents - b.basePriceCents;
    if (filters.sort === "price-desc") return b.basePriceCents - a.basePriceCents;
    return (
      Number(b.isBestseller) - Number(a.isBestseller) ||
      b.totalStock - a.totalStock ||
      a.title.localeCompare(b.title)
    );
  });

  const totalCount = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize).map(toCardShape);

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
      bannerUrl: dbCollection?.imageUrl || null,
      seoTitle: (dbCollection?.seoTitle || title).replace(/\s*[|–-]\s*SYRN$/i, "").trim(),
      seoDescription: dbCollection?.seoDescription || description,
    },
    products: paged,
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
        minCents: Number.isFinite(minFacetPrice) ? minFacetPrice : 0,
        maxCents: maxFacetPrice || 20000,
      },
    },
  };
}

export function staticGetProductBySlugOrHandle(slugOrHandle: string) {
  const store = getStaticStore();
  let product = store.productBySlug.get(slugOrHandle);
  let selectedColorwayId: string | null = null;

  if (!product) {
    const match = store.productByColorwayHandle.get(slugOrHandle);
    if (match) {
      product = match.product;
      selectedColorwayId = match.colorwayId;
    }
  }

  if (!product) return null;

  const relEntries = store.relationsByFromSlug.get(product.slug) || [];
  let relatedProducts = relEntries
    .map((r) => {
      const target = store.productBySlug.get(r.toSlug);
      return target ? { relationType: r.type, product: toCardShape(target) } : null;
    })
    .filter((x): x is { relationType: string; product: ReturnType<typeof toCardShape> } => Boolean(x));

  if (relatedProducts.length < 4) {
    const usedIds = new Set([product.id, ...relatedProducts.map((r) => r.product.id)]);
    const targetCategory =
      product.category === "bras"
        ? "panties"
        : product.category === "panties"
        ? "bras"
        : product.category;

    const fallbacks = store.products
      .filter(
        (p) =>
          !usedIds.has(p.id) &&
          ((product!.eyebrowAesthetic && p.eyebrowAesthetic === product!.eyebrowAesthetic) ||
            p.category === targetCategory)
      )
      .sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller))
      .slice(0, 8 - relatedProducts.length);

    relatedProducts = [
      ...relatedProducts,
      ...fallbacks.map((p) => ({
        relationType: "COMPLETE_THE_LOOK",
        product: toCardShape(p),
      })),
    ];
  }

  return {
    product,
    initialColorwayId: selectedColorwayId || product.colorways[0]?.id || null,
    relatedProducts,
  };
}

export function staticSearchCatalog(query: string, limit = 16) {
  const store = getStaticStore();
  const q = query.trim().toLowerCase();
  if (!q) {
    return { products: [], collections: [], popularSearches: POPULAR_SEARCHES };
  }

  const products = store.products
    .filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.styleNumber || "").toLowerCase().includes(q) ||
        (p.eyebrowAesthetic || "").toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.variants.some(
          (v) => v.sku.toLowerCase().includes(q) || v.colorName.toLowerCase().includes(q)
        )
    )
    .sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(toCardShape);

  const collections = store.collections
    .filter((c) => c.title.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q))
    .slice(0, 6);

  return { products, collections, popularSearches: POPULAR_SEARCHES };
}

export function staticGetSitePage(slug: string) {
  const store = getStaticStore();
  const pg = store.pages[slug];
  if (!pg) return null;
  return {
    slug,
    title: pg.title || slug,
    seoTitle: pg.seoTitle || pg.title || slug,
    seoDescription: pg.seoDescription || "",
    contentHtml: pg.contentHtml || "",
    contentJson: pg,
    isPublished: true,
  };
}

export function staticGetActiveBanners() {
  return getStaticStore().banners;
}

export function staticGetAllCollectionHandles(): string[] {
  const store = getStaticStore();
  const set = new Set<string>();
  for (const c of store.collections) set.add(c.handle.toLowerCase());
  for (const key of Object.keys(CATEGORY_DEFINITIONS)) set.add(key);
  for (const key of Object.keys(OCCASION_COLLECTION_MAP)) set.add(key);
  return Array.from(set);
}

export function staticGetAllProductSlugs(): string[] {
  const store = getStaticStore();
  const set = new Set<string>();
  for (const p of store.products) {
    set.add(p.slug);
    for (const cw of p.colorways) {
      set.add(cw.sourceHandle);
    }
  }
  return Array.from(set);
}

export function staticGetAllSitePageSlugs(): string[] {
  const store = getStaticStore();
  return Object.keys(store.pages);
}

export function staticBuildClientStorePayload() {
  const store = getStaticStore();
  return {
    products: store.products.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      eyebrowAesthetic: p.eyebrowAesthetic,
      basePriceCents: p.basePriceCents,
      compareAtPriceCents: p.compareAtPriceCents,
      isBestseller: p.isBestseller,
      isNewArrival: p.isNewArrival,
      colorways: p.colorways.map((cw) => ({
        id: cw.id,
        sourceHandle: cw.sourceHandle,
        colorName: cw.colorName,
        colorCode: cw.colorCode,
        swatchHex: cw.swatchHex,
        swatchImageUrl: cw.swatchImageUrl,
        swatchCloudinaryUrl: null,
        available: cw.available,
      })),
      media: p.media
        .filter((m) => m.mediaType === "IMAGE")
        .map((m) => ({
          id: m.id,
          colorwayId: m.colorwayId,
          mediaType: m.mediaType,
          role: m.role,
          url: m.url,
          cloudinaryUrl: null,
          cloudinaryPublicId: null,
          previewImageUrl: null,
          altText: m.altText,
        })),
      variants: p.variants.map((v) => ({
        id: v.id,
        colorwayId: v.colorwayId,
        sku: v.sku,
        colorName: v.colorName,
        sizeName: v.sizeName,
        priceCents: v.priceCents,
        compareAtPriceCents: v.compareAtPriceCents,
        inventoryQty: v.inventoryQty,
        available: v.available,
      })),
      styleNumber: p.styleNumber,
      productType: p.productType,
      description: p.description.slice(0, 140),
      fabricComposition: p.fabricComposition,
      tags: p.tags,
      totalStock: p.totalStock,
      collectionHandles: p.collections.map((c) => c.collection.handle.toLowerCase()),
    })),
    collections: store.collections.map((c) => ({
      id: c.id,
      handle: c.handle,
      title: c.title,
      description: (c.description || "").slice(0, 220),
      bannerUrl: c.imageUrl,
    })),
    banners: store.banners,
    pages: Object.entries(store.pages).map(([slug, pg]) => ({
      slug,
      title: pg.title || slug,
      seoTitle: pg.seoTitle || pg.title || slug,
      seoDescription: pg.seoDescription || "",
      contentHtml: "",
    })),
    report: store.migrationReport,
  };
}
