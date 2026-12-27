export function formatPrice(cents: number, showDecimals = false): string {
  const dollars = cents / 100;
  if (!showDecimals && cents % 100 === 0) {
    return `$${dollars.toFixed(0)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showDecimals || cents % 100 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function discountPercent(priceCents: number, compareAtCents?: number | null): number | null {
  if (!compareAtCents || compareAtCents <= priceCents) return null;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

const ALPHA_SIZE_ORDER: Record<string, number> = {
  "ONE SIZE": 0,
  "OS": 0,
  "XXS": 10,
  "XXS DD+": 11,
  "XXS DDD+": 12,
  "XS": 20,
  "XS DD+": 21,
  "XS DDD+": 22,
  "S": 30,
  "S DD+": 31,
  "S DDD+": 32,
  "M": 40,
  "M DD+": 41,
  "M DDD+": 42,
  "L": 50,
  "L DD+": 51,
  "L DDD+": 52,
  "XL": 60,
  "XL DD+": 61,
  "XL DDD+": 62,
  "2X": 70,
  "XXL": 70,
  "2X DD+": 71,
  "3X": 80,
  "XXXL": 80,
  "4X": 90,
};

const CUP_ORDER: Record<string, number> = {
  AA: 1,
  A: 2,
  B: 3,
  C: 4,
  D: 5,
  DD: 6,
  "DD/E": 6,
  DDD: 7,
  "DDD/F": 7,
  F: 7,
  G: 8,
  H: 9,
  I: 10,
};

export function parseBraSize(size: string): { band: string; cup: string } | null {
  const m = size.trim().toUpperCase().match(/^(\d{2})([A-Z/]+)$/);
  if (!m) return null;
  return { band: m[1], cup: m[2] };
}

export function compareSizes(a: string, b: string): number {
  const ua = a.trim().toUpperCase();
  const ub = b.trim().toUpperCase();

  const braA = parseBraSize(ua);
  const braB = parseBraSize(ub);
  if (braA && braB) {
    const bandDiff = parseInt(braA.band, 10) - parseInt(braB.band, 10);
    if (bandDiff !== 0) return bandDiff;
    return (CUP_ORDER[braA.cup] ?? 99) - (CUP_ORDER[braB.cup] ?? 99);
  }
  if (braA) return -1;
  if (braB) return 1;

  const orderA = ALPHA_SIZE_ORDER[ua];
  const orderB = ALPHA_SIZE_ORDER[ub];
  if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
  if (orderA !== undefined) return -1;
  if (orderB !== undefined) return 1;

  return ua.localeCompare(ub);
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeCategorySlug(productType: string, title: string, tags: string[]): string {
  const pt = productType.toLowerCase();
  const t = title.toLowerCase();
  const tagStr = tags.join(" ").toLowerCase();

  if (pt.includes("gift card")) return "gift-cards";
  if (t.includes("set") || t.includes("2-piece") || t.includes("3-piece") || t.includes("4-piece") || tagStr.includes("set:")) {
    return "sets";
  }
  if (pt === "bras" || t.includes(" bra")) return "bras";
  if (pt === "bralettes" || t.includes("bralette")) return "bralettes";
  if (pt === "panties" || t.includes("thong") || t.includes("bikini") || t.includes("brief") || t.includes("hipster") || t.includes("cheeky") || t.includes("g-string")) return "panties";
  if (pt === "corset" || pt === "basque" || t.includes("corset") || t.includes("basque") || t.includes("bustier")) return "corsets";
  if (pt === "bodysuit" || t.includes("bodysuit")) return "bodysuits";
  if (pt === "accessories" || t.includes("gift bag") || t.includes("garter") || t.includes("stocking") || t.includes("pasties")) return "accessories";
  if (pt === "apparel" || tagStr.includes("comfy") || t.includes("lounge") || t.includes("pajama") || t.includes("sleep") || t.includes("short") || t.includes("tee") || t.includes("tank") || t.includes("sweat") || t.includes("robe") || t.includes("cami")) {
    return "lounge-sleep";
  }
  if (pt === "intimate apparel") return "lingerie";
  return "lingerie";
}
