import { NextRequest, NextResponse } from "next/server";
import { getProductBySlugOrHandle } from "@/lib/catalog";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await getProductBySlugOrHandle(slug);
  if (!result) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}
