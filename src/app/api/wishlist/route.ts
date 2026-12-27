import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOrCreateGuestToken, getSession, WISHLIST_COOKIE } from "@/lib/auth";
import { PRODUCT_CARD_INCLUDE } from "@/lib/catalog";

const toggleSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
});

async function fetchWishlist() {
  const session = await getSession();
  if (session?.userId) {
    return prisma.wishlistItem.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      include: {
        product: { include: PRODUCT_CARD_INCLUDE },
        variant: true,
      },
    });
  }
  const guestToken = await getOrCreateGuestToken(WISHLIST_COOKIE);
  return prisma.wishlistItem.findMany({
    where: { guestToken },
    orderBy: { createdAt: "desc" },
    include: {
      product: { include: PRODUCT_CARD_INCLUDE },
      variant: true,
    },
  });
}

export async function GET() {
  const items = await fetchWishlist();
  return NextResponse.json({ items, productIds: items.map((i) => i.productId) });
}

export async function POST(req: NextRequest) {
  try {
    const body = toggleSchema.parse(await req.json());
    const session = await getSession();

    if (session?.userId) {
      const existing = await prisma.wishlistItem.findUnique({
        where: { userId_productId: { userId: session.userId, productId: body.productId } },
      });
      if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
      } else {
        await prisma.wishlistItem.create({
          data: {
            userId: session.userId,
            productId: body.productId,
            variantId: body.variantId ?? null,
          },
        });
      }
    } else {
      const guestToken = await getOrCreateGuestToken(WISHLIST_COOKIE);
      const existing = await prisma.wishlistItem.findUnique({
        where: { guestToken_productId: { guestToken, productId: body.productId } },
      });
      if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
      } else {
        await prisma.wishlistItem.create({
          data: {
            guestToken,
            productId: body.productId,
            variantId: body.variantId ?? null,
          },
        });
      }
    }

    const items = await fetchWishlist();
    return NextResponse.json({ items, productIds: items.map((i) => i.productId) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid wishlist request" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId");
  const session = await getSession();
  if (productId) {
    if (session?.userId) {
      await prisma.wishlistItem.deleteMany({ where: { userId: session.userId, productId } });
    } else {
      const guestToken = await getOrCreateGuestToken(WISHLIST_COOKIE);
      await prisma.wishlistItem.deleteMany({ where: { guestToken, productId } });
    }
  }
  const items = await fetchWishlist();
  return NextResponse.json({ items, productIds: items.map((i) => i.productId) });
}
