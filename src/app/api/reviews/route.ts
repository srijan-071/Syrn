import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { checkRateLimit, reviewSchema, sanitizeText } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`review:${ip}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = reviewSchema.parse(await req.json());
    const session = await getSession();

    let verifiedPurchase = false;
    if (session?.userId) {
      const bought = await prisma.orderItem.findFirst({
        where: {
          productId: body.productId,
          order: { userId: session.userId, paymentStatus: "PAID" },
        },
      });
      verifiedPurchase = Boolean(bought);
    }

    const review = await prisma.review.create({
      data: {
        productId: body.productId,
        userId: session?.userId ?? null,
        authorName: sanitizeText(body.authorName, 80),
        rating: body.rating,
        title: body.title ? sanitizeText(body.title, 120) : null,
        body: sanitizeText(body.body, 2000),
        fitFeedback: body.fitFeedback,
        verifiedPurchase,
        isApproved: true,
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: body.productId, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.product.update({
      where: { id: body.productId },
      data: {
        avgRating: Number((stats._avg.rating ?? 0).toFixed(2)),
        reviewCount: stats._count.rating,
      },
    });

    return NextResponse.json({ review, avgRating: stats._avg.rating ?? 0, reviewCount: stats._count.rating });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid review submission" },
      { status: 400 }
    );
  }
}
