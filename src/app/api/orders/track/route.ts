import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim().toUpperCase();
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();

  if (!orderNumber || !email) {
    return NextResponse.json({ error: "Order number and email are required" }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { orderNumber, email },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "No matching order found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}
