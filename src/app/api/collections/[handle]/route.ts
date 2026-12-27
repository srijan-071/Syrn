import { NextRequest, NextResponse } from "next/server";
import { getCollectionListing, SortOption } from "@/lib/catalog";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle } = await context.params;
  const { searchParams } = new URL(req.url);
  const sort = (searchParams.get("sort") as SortOption) || "bestselling";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("pageSize") || 24)));

  const data = await getCollectionListing(handle, {
    sizes: searchParams.getAll("size").filter(Boolean),
    colors: searchParams.getAll("color").filter(Boolean),
    materials: searchParams.getAll("material").filter(Boolean),
    categories: searchParams.getAll("cat").filter(Boolean),
    minPriceCents: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) * 100 : undefined,
    maxPriceCents: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) * 100 : undefined,
    inStockOnly: searchParams.get("inStock") === "true",
    sort,
    page,
    pageSize,
  });

  if (!data) {
    return NextResponse.json({ error: "Collection not found" }, { status: 404 });
  }
  return NextResponse.json(data);
}
