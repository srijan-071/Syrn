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

export const NAV_COLLECTION_HANDLES = [
  "seductress",
  "romantic",
  "comfy",
  "playful",
  "bras",
  "bralettes",
  "panties",
  "corsets-bodysuits",
  "sets",
  "bridal-edit",
];

export const FEATURED_HOMEPAGE_HANDLES = [
  "seductress",
  "romantic",
  "comfy",
  "playful",
  "bridal-edit",
  "all-nudes",
  "corsets-bodysuits",
  "my-first-rodeo",
];

export const CATEGORY_SHOWCASE_SLUGS = [
  "bras",
  "bralettes",
  "panties",
  "sets",
  "corsets",
  "bodysuits",
  "lounge-sleep",
  "accessories",
];

export const MATERIAL_KEYWORDS = [
  "Lace",
  "Polyamide",
  "Cotton",
  "Modal",
  "Satin",
  "Silk",
  "Tulle",
  "Mesh",
  "Elastane",
  "Nylon",
  "Polyester",
];

export const POPULAR_SEARCHES = [
  "Plunge Bra",
  "Lace Bodysuit",
  "Corset",
  "Seductress Set",
  "Thong",
  "Bralette",
  "Silk",
  "After Dark",
];

export const OCCASION_COLLECTION_MAP: Record<
  string,
  { title: string; description: string; tagMatch: string[]; collections: string[] }
> = {
  "everyday-comfort": {
    title: "Everyday Comfort",
    description:
      "Second-skin modal, brushed cotton, and supportive unlined silhouettes engineered for effortless daily wear.",
    tagMatch: ["Comfy", "Everyday", "Lounge", "Signature Comfy"],
    collections: ["comfy", "everyday-bras", "all-nudes"],
  },
  "date-night": {
    title: "Date Night",
    description:
      "Sculpting sheer tulle, delicate floral lace, and provocative cutouts crafted for unforgettable evenings.",
    tagMatch: ["Seductress", "Date Night", "Romantic", "Diamonds"],
    collections: ["date-night", "seductress", "going-out"],
  },
  bridal: {
    title: "Bridal",
    description:
      "Luminous ivory silks, heirloom-inspired lace, and delicate tulle essentials for every bridal moment.",
    tagMatch: ["Bridal", "Ivory", "Pillow Fight"],
    collections: ["bridal-edit"],
  },
  "special-gifts": {
    title: "Special Gifts",
    description:
      "Curated multi-piece lingerie sets, signature gift bags, and keepsake silhouettes ready to wrap.",
    tagMatch: ["Gift", "Set"],
    collections: ["gift-shop", "gifts-bundles", "gifts-romantic", "gifts-seductress", "gifts-lounge"],
  },
  "weekend-lounge": {
    title: "Weekend Lounge",
    description:
      "Relaxed ribbed knits, plush loungewear, and ultra-soft sleep sets designed for slow mornings.",
    tagMatch: ["Comfy", "Sleep", "Lounge", "Hibernation Nation"],
    collections: ["comfy", "hibernation-nation", "come-home-to-me", "knit-boxers"],
  },
};

export const CATEGORY_DEFINITIONS: Record<
  string,
  { title: string; description: string; categories?: string[]; productTypes?: string[] }
> = {
  all: {
    title: "Shop All",
    description:
      "Explore the complete SYRN collection—from 44-size engineered bras and sheer lace bodysuits to signature loungewear.",
  },
  "new-arrivals": {
    title: "New Arrivals",
    description:
      "The latest silhouettes, seasonal colorways, and limited-edition capsules fresh from the SYRN atelier.",
  },
  bestsellers: {
    title: "Bestsellers",
    description:
      "Signature SYRN icons most loved for second-skin comfort, architectural lift, and intricate lace detailing.",
  },
  bras: {
    title: "Bras",
    description:
      "Precision-engineered bras offered across up to 44 band-and-cup sizes, uniting sculpted support with weightless beauty.",
    categories: ["bras"],
  },
  bralettes: {
    title: "Bralettes",
    description:
      "Wire-free lace, mesh, and modal bralettes with tailored DD+ and DDD+ proportions for natural lift.",
    categories: ["bralettes"],
  },
  panties: {
    title: "Panties",
    description:
      "Featherlight thongs, cheeky hipsters, bikinis, and high-waisted briefs crafted with 100% cotton gussets.",
    categories: ["panties"],
  },
  lingerie: {
    title: "Lingerie",
    description:
      "Romantic slips, sheer skirts, garter belts, and artisanal intimate separates designed to layer or stand alone.",
    categories: ["lingerie", "bras", "bralettes", "panties", "corsets", "bodysuits"],
  },
  corsets: {
    title: "Corsets & Basques",
    description:
      "Boneless and structured corsets, bustiers, and basques tailored to contour the waist and frame the décolletage.",
    categories: ["corsets"],
  },
  bodysuits: {
    title: "Bodysuits",
    description:
      "Statement halter, plunge, and sheer-lace bodysuits made to transition effortlessly from boudoir to evening.",
    categories: ["bodysuits"],
  },
  "lounge-sleep": {
    title: "Lounge & Sleep",
    description:
      "Soft-touch loungewear, boyfriend tees, knit boxers, and relaxed sleep silhouettes for effortless comfort.",
    categories: ["lounge-sleep"],
  },
  sets: {
    title: "Matching Sets",
    description:
      "Harmonized two-, three-, and four-piece lingerie and loungewear sets paired by silhouette and shade.",
    categories: ["sets"],
  },
  accessories: {
    title: "Accessories",
    description:
      "Garter belts, hosiery, satin eye masks, gift bags, and finishing accents designed to complete the look.",
    categories: ["accessories"],
  },
};
