"use client";

import { compareSizes } from "./format";
import {
  CATEGORY_DEFINITIONS,
  CollectionFilterParams,
  OCCASION_COLLECTION_MAP,
  POPULAR_SEARCHES,
} from "./catalog-constants";
import type { AuthUser, CartSummary } from "@/components/providers/StoreProvider";

import type { ProductCardData } from "@/components/catalog/ProductCard";

export const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export interface StaticProductRecord extends ProductCardData {
  styleNumber: string | null;
  productType: string;
  description: string;
  fabricComposition: string | null;
  tags: string[];
  totalStock: number;
  collectionHandles: string[];
}

export interface StaticStoreBundle {
  products: StaticProductRecord[];
  collections: Array<{
    id: string;
    handle: string;
    title: string;
    description: string;
    bannerUrl: string | null;
  }>;
  banners: Array<{
    id: string;
    slot: string;
    title: string;
    subtitle: string | null;
    eyebrow: string | null;
    ctaLabel: string | null;
    ctaHref: string | null;
    desktopImgUrl: string;
    videoUrl: string | null;
    position: number;
  }>;
  pages: Array<{
    slug: string;
    title: string;
    seoTitle: string;
    seoDescription: string;
    contentHtml: string;
  }>;
  report: Record<string, unknown> | null;
}

let bundlePromise: Promise<StaticStoreBundle> | null = null;

export async function loadStaticStoreData(): Promise<StaticStoreBundle> {
  if (!bundlePromise) {
    bundlePromise = fetch(`${BASE_PATH}/static-store-data.json`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load static catalog index");
        return res.json() as Promise<StaticStoreBundle>;
      })
      .catch(() => ({
        products: [],
        collections: [],
        banners: [],
        pages: [],
        report: null,
      }));
  }
  return bundlePromise;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota
  }
}

interface StoredCartState {
  items: Array<{ id: string; variantId: string; quantity: number }>;
  couponCode: string | null;
}

const CART_KEY = "syrn_static_cart_v1";
const WISH_KEY = "syrn_static_wishlist_v1";
const USERS_KEY = "syrn_static_users_v1";
const SESSION_KEY = "syrn_static_session_v1";
const ORDERS_KEY = "syrn_static_orders_v1";
const ADDR_KEY = "syrn_static_addresses_v1";
const REV_KEY = "syrn_static_reviews_v1";

export async function staticGetCartState(): Promise<CartSummary> {
  const stored = readJson<StoredCartState>(CART_KEY, { items: [], couponCode: null });
  if (stored.items.length === 0) {
    return {
      items: [],
      itemCount: 0,
      subtotalCents: 0,
      discountCents: 0,
      appliedCoupon: null,
      shippingCents: 0,
      taxCents: 0,
      totalCents: 0,
      freeShippingThresholdCents: 7500,
      remainingForFreeShippingCents: 7500,
      freeShippingProgress: 0,
    };
  }
  const bundle = await loadStaticStoreData();

  const variantLookup = new Map<
    string,
    { product: StaticProductRecord; variant: StaticProductRecord["variants"][number] }
  >();
  for (const p of bundle.products) {
    for (const v of p.variants) {
      variantLookup.set(v.id, { product: p, variant: v });
    }
  }

  const hydratedItems = stored.items
    .map((entry) => {
      const found = variantLookup.get(entry.variantId);
      if (!found) return null;
      const cwMedia = found.product.media.filter(
        (m) => m.mediaType === "IMAGE" && m.colorwayId === found.variant.colorwayId
      );
      const fallbackImg = found.product.media.find((m) => m.mediaType === "IMAGE");
      const firstMedia = cwMedia[0] || fallbackImg;
      return {
        id: entry.id,
        productId: found.product.id,
        variantId: found.variant.id,
        quantity: entry.quantity,
        variant: {
          id: found.variant.id,
          sku: found.variant.sku,
          colorwayId: found.variant.colorwayId,
          colorName: found.variant.colorName,
          sizeName: found.variant.sizeName,
          priceCents: found.variant.priceCents,
          compareAtPriceCents: found.variant.compareAtPriceCents,
          inventoryQty: found.variant.inventoryQty,
          available: found.variant.available,
          imageUrl: firstMedia?.url || null,
          cloudinaryUrl: firstMedia?.cloudinaryUrl || null,
        },
        product: {
          id: found.product.id,
          slug: found.product.slug,
          title: found.product.title,
          category: found.product.category,
          media: firstMedia
            ? [{ url: firstMedia.url, cloudinaryUrl: firstMedia.cloudinaryUrl }]
            : [],
        },
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotalCents = hydratedItems.reduce(
    (sum, it) => sum + it.variant.priceCents * it.quantity,
    0
  );
  const itemCount = hydratedItems.reduce((sum, it) => sum + it.quantity, 0);

  let discountCents = 0;
  let appliedCoupon: { code: string; description: string | null } | null = null;
  if (stored.couponCode === "WELCOME15" && subtotalCents >= 5000) {
    discountCents = Math.round(subtotalCents * 0.15);
    appliedCoupon = { code: "WELCOME15", description: "15% off your first SYRN order" };
  } else if (stored.couponCode === "ATELIER20" && subtotalCents >= 12500) {
    discountCents = 2000;
    appliedCoupon = { code: "ATELIER20", description: "$20 off orders $125+" };
  }

  const freeShippingThresholdCents = 7500;
  const discountedSub = Math.max(0, subtotalCents - discountCents);
  const shippingCents = subtotalCents === 0 ? 0 : discountedSub >= freeShippingThresholdCents ? 0 : 800;
  const taxCents = Math.round((discountedSub * 825) / 10000);
  const totalCents = discountedSub + shippingCents + taxCents;
  const remainingForFreeShippingCents = Math.max(0, freeShippingThresholdCents - discountedSub);
  const freeShippingProgress = Math.min(
    100,
    Math.round((discountedSub / freeShippingThresholdCents) * 100)
  );

  return {
    items: hydratedItems,
    itemCount,
    subtotalCents,
    discountCents,
    appliedCoupon,
    shippingCents,
    taxCents,
    totalCents,
    freeShippingThresholdCents,
    remainingForFreeShippingCents,
    freeShippingProgress,
  };
}

export async function staticAddToCart(variantId: string, quantity = 1) {
  const bundle = await loadStaticStoreData();
  let targetVariant: StaticProductRecord["variants"][number] | null = null;
  for (const p of bundle.products) {
    const found = p.variants.find((v) => v.id === variantId);
    if (found) {
      targetVariant = found;
      break;
    }
  }
  if (!targetVariant || !targetVariant.available || targetVariant.inventoryQty <= 0) {
    return { ok: false as const, error: "This size is currently unavailable" };
  }

  const stored = readJson<StoredCartState>(CART_KEY, { items: [], couponCode: null });
  const existing = stored.items.find((i) => i.variantId === variantId);
  if (existing) {
    existing.quantity = Math.min(targetVariant.inventoryQty, existing.quantity + quantity);
  } else {
    stored.items.push({
      id: `ci_${variantId}`,
      variantId,
      quantity: Math.min(targetVariant.inventoryQty, quantity),
    });
  }
  writeJson(CART_KEY, stored);
  return { ok: true as const, cart: await staticGetCartState() };
}

export async function staticUpdateCartItem(itemId: string, quantity: number) {
  const stored = readJson<StoredCartState>(CART_KEY, { items: [], couponCode: null });
  if (quantity <= 0) {
    stored.items = stored.items.filter((i) => i.id !== itemId);
  } else {
    stored.items = stored.items.map((i) => (i.id === itemId ? { ...i, quantity } : i));
  }
  writeJson(CART_KEY, stored);
  return { ok: true as const, cart: await staticGetCartState() };
}

export async function staticRemoveCartItem(itemId: string) {
  const stored = readJson<StoredCartState>(CART_KEY, { items: [], couponCode: null });
  stored.items = stored.items.filter((i) => i.id !== itemId);
  writeJson(CART_KEY, stored);
  return staticGetCartState();
}

export async function staticApplyCoupon(code: string | null) {
  const normalized = code ? code.trim().toUpperCase() : null;
  if (normalized && normalized !== "WELCOME15" && normalized !== "ATELIER20") {
    return { ok: false as const, error: "Valid promo codes: WELCOME15 or ATELIER20" };
  }
  const current = await staticGetCartState();
  if (normalized === "WELCOME15" && current.subtotalCents < 5000) {
    return { ok: false as const, error: "WELCOME15 requires a $50 minimum subtotal" };
  }
  if (normalized === "ATELIER20" && current.subtotalCents < 12500) {
    return { ok: false as const, error: "ATELIER20 requires a $125 minimum subtotal" };
  }
  const stored = readJson<StoredCartState>(CART_KEY, { items: [], couponCode: null });
  stored.couponCode = normalized;
  writeJson(CART_KEY, stored);
  return { ok: true as const, cart: await staticGetCartState() };
}

export function staticGetWishlistIds(): string[] {
  return readJson<string[]>(WISH_KEY, []);
}

export async function staticGetWishlistEntries() {
  const ids = staticGetWishlistIds();
  const bundle = await loadStaticStoreData();
  return ids
    .map((pid) => {
      const product = bundle.products.find((p) => p.id === pid);
      return product ? { id: `w_${pid}`, productId: pid, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
}

export function staticToggleWishlist(productId: string): string[] {
  const ids = staticGetWishlistIds();
  const next = ids.includes(productId)
    ? ids.filter((id) => id !== productId)
    : [productId, ...ids];
  writeJson(WISH_KEY, next);
  return next;
}

export async function staticSearchClient(query: string, limit = 16) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { products: [], collections: [], popularSearches: POPULAR_SEARCHES };
  }
  const bundle = await loadStaticStoreData();
  const products = bundle.products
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
    .slice(0, limit);

  const collections = bundle.collections
    .filter((c) => c.title.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q))
    .slice(0, 6);

  return { products, collections, popularSearches: POPULAR_SEARCHES };
}

export async function staticFilterCollectionClient(
  handle: string,
  filters: CollectionFilterParams
) {
  const bundle = await loadStaticStoreData();
  const normalized = handle.toLowerCase();
  const occasionDef = OCCASION_COLLECTION_MAP[normalized];
  const categoryDef = CATEGORY_DEFINITIONS[normalized];
  const knownCollection = bundle.collections.find((c) => c.handle.toLowerCase() === normalized);

  let baseline: StaticProductRecord[];
  if (knownCollection) {
    baseline = bundle.products.filter((p) => p.collectionHandles.includes(normalized));
  } else if (occasionDef) {
    baseline = bundle.products.filter(
      (p) =>
        p.collectionHandles.some((h) => occasionDef.collections.includes(h)) ||
        p.tags.some((t) => occasionDef.tagMatch.includes(t))
    );
  } else if (categoryDef?.categories?.length) {
    baseline = bundle.products.filter((p) => categoryDef.categories!.includes(p.category));
  } else if (normalized === "new-arrivals") {
    baseline = bundle.products.filter((p) => p.isNewArrival);
  } else if (normalized === "bestsellers") {
    baseline = bundle.products.filter((p) => p.isBestseller);
  } else {
    baseline = bundle.products;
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
      const hasVar = p.variants.some(
        (v) =>
          (!filters.colors?.length || filters.colors.includes(v.colorName)) &&
          (!filters.sizes?.length || filters.sizes.includes(v.sizeName)) &&
          (!filters.inStockOnly || v.available)
      );
      if (!hasVar) return false;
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

  const pageSize = filters.pageSize ?? 24;
  const page = Math.max(1, filters.page ?? 1);
  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return { products: paged, totalCount, page, totalPages };
}

export interface StaticUserRecord {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: "CUSTOMER" | "ADMIN";
}

export interface StaticOrderRecord {
  id: string;
  orderNumber: string;
  email: string;
  orderStatus: string;
  paymentStatus: string;
  paymentProvider: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  trackingUrl: string | null;
  estimatedDelivery: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    title: string;
    colorName: string;
    sizeName: string;
    quantity: number;
    totalCents: number;
  }>;
}

export function staticGetCurrentUser(): AuthUser | null {
  return readJson<AuthUser | null>(SESSION_KEY, null);
}

export function staticRegisterUser(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}) {
  const users = readJson<StaticUserRecord[]>(USERS_KEY, []);
  const normEmail = input.email.trim().toLowerCase();
  if (users.some((u) => u.email === normEmail)) {
    return { ok: false as const, error: "An account with this email already exists in this browser" };
  }
  const user: StaticUserRecord = {
    id: `usr_${Date.now()}`,
    email: normEmail,
    password: input.password,
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone || "",
    role: "CUSTOMER",
  };
  writeJson(USERS_KEY, [...users, user]);
  const session: AuthUser = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone || null,
    role: user.role,
  };
  writeJson(SESSION_KEY, session);
  return { ok: true as const, user: session };
}

export function staticLoginUser(email: string, password: string, adminDemo = false) {
  if (adminDemo) {
    const adminSession: AuthUser = {
      id: "usr_static_admin",
      email: email.trim().toLowerCase() || "preview@syrnstyle.shop",
      firstName: "SYRN",
      lastName: "Preview Admin",
      phone: null,
      role: "ADMIN",
    };
    writeJson(SESSION_KEY, adminSession);
    return { ok: true as const, user: adminSession };
  }
  const users = readJson<StaticUserRecord[]>(USERS_KEY, []);
  const found = users.find(
    (u) => u.email === email.trim().toLowerCase() && u.password === password
  );
  if (!found) {
    return { ok: false as const, error: "Invalid credentials for this browser session (create an account first)" };
  }
  const session: AuthUser = {
    id: found.id,
    email: found.email,
    firstName: found.firstName,
    lastName: found.lastName,
    phone: found.phone || null,
    role: found.role,
  };
  writeJson(SESSION_KEY, session);
  return { ok: true as const, user: session };
}

export function staticLogoutUser() {
  writeJson(SESSION_KEY, null);
}

export function staticUpdateUserProfile(data: {
  firstName: string;
  lastName: string;
  phone?: string;
}) {
  const cur = staticGetCurrentUser();
  if (!cur) return { ok: false as const };
  const next: AuthUser = { ...cur, firstName: data.firstName, lastName: data.lastName, phone: data.phone || null };
  writeJson(SESSION_KEY, next);
  return { ok: true as const, user: next };
}

export function staticGetAddresses() {
  return readJson<
    Array<{
      id: string;
      label: string | null;
      firstName: string;
      lastName: string;
      line1: string;
      line2: string | null;
      city: string;
      state: string;
      postalCode: string;
      country: string;
      isDefault: boolean;
    }>
  >(ADDR_KEY, []);
}

export function staticAddAddress(addr: {
  label?: string;
  firstName: string;
  lastName: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}) {
  const list = staticGetAddresses();
  const next = [
    ...list,
    {
      id: `addr_${Date.now()}`,
      label: addr.label || "Home",
      firstName: addr.firstName,
      lastName: addr.lastName,
      line1: addr.line1,
      line2: null,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || "US",
      isDefault: list.length === 0,
    },
  ];
  writeJson(ADDR_KEY, next);
  return next;
}

export function staticDeleteAddress(id: string) {
  const next = staticGetAddresses().filter((a) => a.id !== id);
  writeJson(ADDR_KEY, next);
  return next;
}

export async function staticPlaceSandboxOrder(input: {
  email: string;
  shippingMethod: "standard" | "express";
}) {
  const cart = await staticGetCartState();
  if (cart.items.length === 0) {
    return { ok: false as const, error: "Your bag is empty" };
  }
  const shippingCents =
    input.shippingMethod === "express"
      ? 2200
      : cart.subtotalCents - cart.discountCents >= cart.freeShippingThresholdCents
      ? 0
      : 800;
  const discountedSub = Math.max(0, cart.subtotalCents - cart.discountCents);
  const taxCents = Math.round((discountedSub * 825) / 10000);
  const totalCents = discountedSub + shippingCents + taxCents;

  const ordNum = `SYRN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;
  const order: StaticOrderRecord = {
    id: `ord_${Date.now()}`,
    orderNumber: ordNum,
    email: input.email.trim().toLowerCase(),
    orderStatus: "CONFIRMED",
    paymentStatus: "PAID_SANDBOX",
    paymentProvider: "Static Browser Demo Checkout",
    subtotalCents: cart.subtotalCents,
    discountCents: cart.discountCents,
    shippingCents,
    taxCents,
    totalCents,
    trackingNumber: null,
    trackingCarrier: null,
    trackingUrl: null,
    estimatedDelivery: input.shippingMethod === "express" ? "1–2 business days" : "4–6 business days",
    createdAt: new Date().toISOString(),
    items: cart.items.map((it) => ({
      id: it.id,
      title: it.product.title,
      colorName: it.variant.colorName,
      sizeName: it.variant.sizeName,
      quantity: it.quantity,
      totalCents: it.variant.priceCents * it.quantity,
    })),
  };

  const orders = readJson<StaticOrderRecord[]>(ORDERS_KEY, []);
  writeJson(ORDERS_KEY, [order, ...orders]);
  writeJson(CART_KEY, { items: [], couponCode: null });
  return { ok: true as const, order };
}

export function staticGetOrders() {
  return readJson<StaticOrderRecord[]>(ORDERS_KEY, []);
}

export function staticTrackOrder(orderNumber: string, email: string) {
  const orders = staticGetOrders();
  const found = orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase() &&
      o.email === email.trim().toLowerCase()
  );
  return found || null;
}

export function staticGetLocalReviews(productId: string) {
  const map = readJson<
    Record<
      string,
      Array<{
        id: string;
        authorName: string;
        rating: number;
        title: string | null;
        body: string;
        fitFeedback: string;
        verifiedPurchase: boolean;
        createdAt: string;
      }>
    >
  >(REV_KEY, {});
  return map[productId] || [];
}

export function staticAddReview(
  productId: string,
  review: {
    authorName: string;
    rating: number;
    title: string;
    body: string;
    fitFeedback: string;
  }
) {
  const map = readJson<Record<string, ReturnType<typeof staticGetLocalReviews>>>(REV_KEY, {});
  const nextItem = {
    id: `rev_${Date.now()}`,
    authorName: review.authorName,
    rating: review.rating,
    title: review.title || null,
    body: review.body,
    fitFeedback: review.fitFeedback,
    verifiedPurchase: false,
    createdAt: new Date().toISOString(),
  };
  map[productId] = [nextItem, ...(map[productId] || [])];
  writeJson(REV_KEY, map);
  return nextItem;
}

export async function staticGetAdminOverview() {
  const bundle = await loadStaticStoreData();
  const orders = staticGetOrders();
  const report = (bundle.report || {}) as Record<string, number>;
  const lowStockVariants = bundle.products
    .flatMap((p) =>
      p.variants
        .filter((v) => v.inventoryQty > 0 && v.inventoryQty <= 5)
        .map((v) => ({
          id: v.id,
          sku: v.sku,
          colorName: v.colorName,
          sizeName: v.sizeName,
          inventoryQty: v.inventoryQty,
          product: { id: p.id, slug: p.slug, title: p.title },
        }))
    )
    .sort((a, b) => a.inventoryQty - b.inventoryQty)
    .slice(0, 20);

  return {
    metrics: {
      revenueCents: orders.reduce((s, o) => s + o.totalCents, 0),
      ordersCount: orders.length,
      customersCount: readJson<StaticUserRecord[]>(USERS_KEY, []).length,
      productsCount: bundle.products.length,
      variantsCount: bundle.products.reduce((s, p) => s + p.variants.length, 0),
      subscribersCount: readJson<string[]>("syrn_static_newsletter_v1", []).length,
    },
    lowStockVariants,
    recentOrders: orders.slice(0, 15).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      email: o.email,
      totalCents: o.totalCents,
      orderStatus: o.orderStatus,
      createdAt: o.createdAt,
    })),
    emailLogs: [],
    latestMigration: report
      ? {
          totalSourceProducts: Number(report.totalSourceProducts || 725),
          importedCanonicalProducts: Number(report.importedCanonicalProducts || bundle.products.length),
          importedColorways: Number(report.importedColorways || 725),
          totalSourceVariants: Number(report.totalSourceVariants || 8437),
          importedVariants: Number(report.importedVariants || 8437),
          totalSourceImages: Number(report.totalSourceImages || 2887),
          importedImages: Number(report.importedImages || 2887),
          totalSourceVideos: Number(report.totalSourceVideos || 229),
          importedVideos: Number(report.importedVideos || 229),
          missingImagesCount: Number(report.missingImagesCount || 0),
          missingVideosCount: Number(report.missingVideosCount || 0),
          missingVariantsCount: Number(report.missingVariantsCount || 0),
          missingDescriptionsCount: Number(report.missingDescriptionsCount || 0),
          failedImportsCount: Number(report.failedImportsCount || 0),
          createdAt: String(report.generatedAt || new Date().toISOString()),
        }
      : null,
  };
}

export function staticSubscribeNewsletter(email: string) {
  const norm = email.trim().toLowerCase();
  if (!norm.includes("@")) return { ok: false as const, error: "Please enter a valid email address." };
  const list = readJson<string[]>("syrn_static_newsletter_v1", []);
  if (!list.includes(norm)) writeJson("syrn_static_newsletter_v1", [norm, ...list]);
  return { ok: true as const };
}

export function staticSubmitContact(entry: {
  name: string;
  email: string;
  orderRef?: string;
  topic: string;
  message: string;
}) {
  if (!entry.name.trim() || !entry.email.includes("@") || !entry.message.trim()) {
    return { ok: false as const, error: "Please fill out all required fields." };
  }
  const existing = readJson<unknown[]>("syrn_static_contacts_v1", []);
  writeJson("syrn_static_contacts_v1", [{ ...entry, createdAt: new Date().toISOString() }, ...existing]);
  return { ok: true as const };
}

export { compareSizes };
