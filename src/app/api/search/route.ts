import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/catalog";
import { checkRateLimit } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`search:${ip}`, 90, 60_000).allowed) {
    return NextResponse.json({ error: "Too many search requests" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const limit = Math.min(32, Math.max(1, Number(searchParams.get("limit") || 12)));

  const data = await searchCatalog(q, limit);
  return NextResponse.json(data);
}
