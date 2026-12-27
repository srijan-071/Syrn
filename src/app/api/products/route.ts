import { NextRequest, NextResponse } from "next/server";
import { getCollectionListing, SortOption } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "all";
  const sort = (searchParams.get("sort") as SortOption) || "bestselling";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("pageSize") || 24)));

  const sizes = searchParams.getAll("size").filter(Boolean);
  const colors = searchParams.getAll("color").filter(Boolean);
  const materials = searchParams.getAll("material").filter(Boolean);
  const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) * 100 : undefined;
  const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) * 100 : undefined;
  const inStockOnly = searchParams.get("inStock") === "true";

  const data = await getCollectionListing(category, {
    sizes,
    colors,
    materials,
    minPriceCents: minPrice,
    maxPriceCents: maxPrice,
    inStockOnly,
    sort,
    page,
    pageSize,
  });

  if (!data) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }
  return NextResponse.json(data);
}
