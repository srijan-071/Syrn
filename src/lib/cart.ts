import { cookies } from "next/headers";
import crypto from "crypto";
import { MediaType, Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { CART_COOKIE, getSession } from "./auth";
import { getSiteSettings } from "./catalog";

export const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          media: {
            where: { mediaType: MediaType.IMAGE },
            orderBy: { position: "asc" as const },
            take: 1,
            select: { url: true, cloudinaryUrl: true },
          },
        },
      },
      variant: {
        select: {
          id: true,
          sku: true,
          colorwayId: true,
          colorName: true,
          sizeName: true,
          priceCents: true,
          compareAtPriceCents: true,
          inventoryQty: true,
          available: true,
          imageUrl: true,
          cloudinaryUrl: true,
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

export async function getActiveCart(createIfMissing = false) {
  const session = await getSession();
  const cookieStore = await cookies();
  let guestToken = cookieStore.get(CART_COOKIE)?.value;

  if (session?.userId) {
    let userCart = await prisma.cart.findFirst({
      where: { userId: session.userId },
      include: CART_INCLUDE,
    });

    // Merge guest cart into user cart if both exist
    if (guestToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { sessionToken: guestToken },
        include: { items: true },
      });
      if (guestCart && guestCart.items.length > 0) {
        if (!userCart) {
          userCart = await prisma.cart.create({
            data: { userId: session.userId },
            include: CART_INCLUDE,
          });
        }
        for (const gi of guestCart.items) {
          await prisma.cartItem.upsert({
            where: { cartId_variantId: { cartId: userCart.id, variantId: gi.variantId } },
            create: {
              cartId: userCart.id,
              productId: gi.productId,
              variantId: gi.variantId,
              quantity: gi.quantity,
            },
            update: { quantity: { increment: gi.quantity } },
          });
        }
        await prisma.cart.delete({ where: { id: guestCart.id } });
        userCart = await prisma.cart.findUnique({
          where: { id: userCart.id },
          include: CART_INCLUDE,
        });
      }
    }

    if (!userCart && createIfMissing) {
      userCart = await prisma.cart.create({
        data: { userId: session.userId },
        include: CART_INCLUDE,
      });
    }
    return userCart;
  }

  if (!guestToken && !createIfMissing) return null;

  if (!guestToken && createIfMissing) {
    guestToken = crypto.randomUUID();
    const isHttps = (process.env.NEXT_PUBLIC_SITE_URL || "").startsWith("https://");
    cookieStore.set(CART_COOKIE, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 60,
    });
  }

  if (!guestToken) return null;

  let cart = await prisma.cart.findUnique({
    where: { sessionToken: guestToken },
    include: CART_INCLUDE,
  });

  if (!cart && createIfMissing) {
    cart = await prisma.cart.create({
      data: { sessionToken: guestToken },
      include: CART_INCLUDE,
    });
  }
  return cart;
}

export async function summarizeCart(
  cart: Awaited<ReturnType<typeof getActiveCart>>,
  shippingMethod: "standard" | "express" = "standard"
) {
  const settings = await getSiteSettings();
  const items = cart?.items ?? [];
  const subtotalCents = items.reduce((sum, item) => sum + item.variant.priceCents * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  let discountCents = 0;
  let appliedCoupon: { code: string; description: string | null } | null = null;

  if (cart?.couponCode && subtotalCents > 0) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: cart.couponCode.toUpperCase() },
    });
    const now = new Date();
    if (
      coupon &&
      coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.expiresAt || coupon.expiresAt >= now) &&
      (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
      subtotalCents >= coupon.minSubtotalCents
    ) {
      discountCents =
        coupon.discountType === "PERCENTAGE"
          ? Math.round((subtotalCents * coupon.discountValue) / 100)
          : Math.min(subtotalCents, coupon.discountValue);
      appliedCoupon = { code: coupon.code, description: coupon.description };
    }
  }

  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const qualifiedFreeShipping = discountedSubtotal >= settings.freeShippingCents;
  const shippingCents =
    items.length === 0
      ? 0
      : shippingMethod === "express"
      ? settings.expressShippingCents
      : qualifiedFreeShipping
      ? 0
      : settings.standardShippingCents;

  const taxCents = Math.round((discountedSubtotal * settings.taxRateBps) / 10000);
  const totalCents = discountedSubtotal + shippingCents + taxCents;

  return {
    items,
    itemCount,
    subtotalCents,
    discountCents,
    appliedCoupon,
    shippingCents,
    taxCents,
    totalCents,
    freeShippingThresholdCents: settings.freeShippingCents,
    remainingForFreeShippingCents: Math.max(0, settings.freeShippingCents - discountedSubtotal),
    freeShippingProgress: Math.min(100, Math.round((discountedSubtotal / Math.max(1, settings.freeShippingCents)) * 100)),
  };
}
