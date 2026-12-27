import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [products, variants, collections] = await Promise.all([
      prisma.product.count(),
      prisma.productVariant.count(),
      prisma.collection.count(),
    ]);
    return NextResponse.json({
      status: "ok",
      database: "connected",
      counts: { products, variants, collections },
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
