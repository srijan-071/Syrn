import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { CART_INCLUDE, getActiveCart, summarizeCart } from "@/lib/cart";

const addSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(25).default(1),
});

const patchSchema = z.object({
  itemId: z.string().optional(),
  variantId: z.string().optional(),
  newVariantId: z.string().optional(),
  quantity: z.number().int().min(0).max(25).optional(),
  couponCode: z.string().max(40).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const shipping = req.nextUrl.searchParams.get("shipping") === "express" ? "express" : "standard";
  const cart = await getActiveCart(false);
  const summary = await summarizeCart(cart, shipping);
  return NextResponse.json(summary);
}

export async function POST(req: NextRequest) {
  try {
    const body = addSchema.parse(await req.json());
    const variant = await prisma.productVariant.findUnique({
      where: { id: body.variantId },
      include: { product: { select: { id: true, status: true } } },
    });

    if (!variant || variant.product.status !== "ACTIVE") {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }
    if (!variant.available || variant.inventoryQty <= 0) {
      return NextResponse.json({ error: "This size and shade is currently out of stock" }, { status: 409 });
    }

    const cart = await getActiveCart(true);
    if (!cart) {
      return NextResponse.json({ error: "Could not initialize cart" }, { status: 500 });
    }

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    });
    const nextQty = (existing?.quantity ?? 0) + body.quantity;
    if (nextQty > variant.inventoryQty) {
      return NextResponse.json(
        { error: `Only ${variant.inventoryQty} left in stock for ${variant.colorName} / ${variant.sizeName}` },
        { status: 409 }
      );
    }

    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
      create: {
        cartId: cart.id,
        productId: variant.productId,
        variantId: variant.id,
        quantity: body.quantity,
      },
      update: { quantity: nextQty },
    });

    const refreshed = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: CART_INCLUDE,
    });
    return NextResponse.json(await summarizeCart(refreshed));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid cart request" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = patchSchema.parse(await req.json());
    const cart = await getActiveCart(true);
    if (!cart) return NextResponse.json({ error: "Cart unavailable" }, { status: 500 });

    if (body.couponCode !== undefined) {
      if (body.couponCode === null || body.couponCode.trim() === "") {
        await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      } else {
        const code = body.couponCode.trim().toUpperCase();
        const coupon = await prisma.coupon.findUnique({ where: { code } });
        const now = new Date();
        if (
          !coupon ||
          !coupon.isActive ||
          (coupon.startsAt && coupon.startsAt > now) ||
          (coupon.expiresAt && coupon.expiresAt < now) ||
          (coupon.maxUses && coupon.usedCount >= coupon.maxUses)
        ) {
          return NextResponse.json({ error: "Invalid or expired promo code" }, { status: 400 });
        }
        await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code } });
      }
    }

    if (body.itemId) {
      const item = await prisma.cartItem.findFirst({
        where: { id: body.itemId, cartId: cart.id },
      });
      if (!item) return NextResponse.json({ error: "Cart item not found" }, { status: 404 });

      if (body.quantity !== undefined && body.quantity <= 0) {
        await prisma.cartItem.delete({ where: { id: item.id } });
      } else if (body.newVariantId && body.newVariantId !== item.variantId) {
        const newVariant = await prisma.productVariant.findUnique({ where: { id: body.newVariantId } });
        if (!newVariant || !newVariant.available || newVariant.inventoryQty <= 0) {
          return NextResponse.json({ error: "Selected variant is out of stock" }, { status: 409 });
        }
        const qty = Math.min(body.quantity ?? item.quantity, newVariant.inventoryQty);
        await prisma.cartItem.delete({ where: { id: item.id } });
        await prisma.cartItem.upsert({
          where: { cartId_variantId: { cartId: cart.id, variantId: newVariant.id } },
          create: {
            cartId: cart.id,
            productId: newVariant.productId,
            variantId: newVariant.id,
            quantity: qty,
          },
          update: { quantity: { increment: qty } },
        });
      } else if (body.quantity !== undefined) {
        const variant = await prisma.productVariant.findUnique({ where: { id: item.variantId } });
        if (!variant || !variant.available || body.quantity > variant.inventoryQty) {
          return NextResponse.json(
            { error: `Only ${variant?.inventoryQty ?? 0} available in stock` },
            { status: 409 }
          );
        }
        await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: body.quantity } });
      }
    }

    const refreshed = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: CART_INCLUDE,
    });
    return NextResponse.json(await summarizeCart(refreshed));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update cart" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const itemId = req.nextUrl.searchParams.get("itemId");
  const cart = await getActiveCart(false);
  if (!cart) return NextResponse.json(await summarizeCart(null));

  if (itemId) {
    await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  const refreshed = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: CART_INCLUDE,
  });
  return NextResponse.json(await summarizeCart(refreshed));
}
