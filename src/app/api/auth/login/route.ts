import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  CART_COOKIE,
  setSessionCookie,
  verifyPassword,
  WISHLIST_COOKIE,
} from "@/lib/auth";
import { checkRateLimit, loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`login:${ip}`, 15, 60_000).allowed) {
    return NextResponse.json({ error: "Too many login attempts" }, { status: 429 });
  }

  try {
    const body = loginSchema.parse(await req.json());
    const email = body.email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Merge guest wishlist & cart
    const cookieStore = await cookies();
    const wishToken = cookieStore.get(WISHLIST_COOKIE)?.value;
    if (wishToken) {
      const guestWish = await prisma.wishlistItem.findMany({ where: { guestToken: wishToken } });
      for (const item of guestWish) {
        await prisma.wishlistItem.upsert({
          where: { userId_productId: { userId: user.id, productId: item.productId } },
          create: { userId: user.id, productId: item.productId, variantId: item.variantId },
          update: {},
        });
      }
      await prisma.wishlistItem.deleteMany({ where: { guestToken: wishToken } });
    }

    const cartToken = cookieStore.get(CART_COOKIE)?.value;
    if (cartToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { sessionToken: cartToken },
        include: { items: true },
      });
      if (guestCart && guestCart.items.length > 0) {
        let userCart = await prisma.cart.findFirst({ where: { userId: user.id } });
        if (!userCart) {
          userCart = await prisma.cart.create({ data: { userId: user.id } });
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
      }
    }

    await setSessionCookie({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid login request" },
      { status: 400 }
    );
  }
}
