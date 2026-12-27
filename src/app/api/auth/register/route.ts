import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  setSessionCookie,
  WISHLIST_COOKIE,
  CART_COOKIE,
} from "@/lib/auth";
import { checkRateLimit, registerSchema, sanitizeText } from "@/lib/validation";
import { sendTransactionalEmail } from "@/lib/email";

async function mergeGuestDataToUser(userId: string) {
  const cookieStore = await cookies();
  const wishToken = cookieStore.get(WISHLIST_COOKIE)?.value;
  if (wishToken) {
    const guestWish = await prisma.wishlistItem.findMany({ where: { guestToken: wishToken } });
    for (const item of guestWish) {
      await prisma.wishlistItem.upsert({
        where: { userId_productId: { userId, productId: item.productId } },
        create: { userId, productId: item.productId, variantId: item.variantId },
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
      const userCart = await prisma.cart.create({ data: { userId } });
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
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`register:${ip}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: "Too many registration attempts" }, { status: 429 });
  }

  try {
    const body = registerSchema.parse(await req.json());
    const email = body.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: sanitizeText(body.firstName, 80),
        lastName: sanitizeText(body.lastName, 80),
        phone: body.phone ? sanitizeText(body.phone, 30) : null,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
      },
    });

    await mergeGuestDataToUser(user.id);
    await setSessionCookie({ userId: user.id, email: user.email, role: "CUSTOMER" });

    await sendTransactionalEmail({
      to: user.email,
      subject: "Welcome to SYRN — Your Account Is Ready",
      template: "account_welcome",
      html: `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:32px">
        <p style="letter-spacing:0.25em;font-size:11px;color:#642E3D">SYRN</p>
        <h1 style="font-weight:400">Welcome, ${user.firstName}.</h1>
        <p style="font-family:sans-serif;font-size:14px">Your private account on syrnstyle.shop is ready for seamless wishlists, order tracking, and saved addresses.</p>
      </div>`,
    });

    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid registration input" },
      { status: 400 }
    );
  }
}
