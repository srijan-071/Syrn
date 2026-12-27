import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getRawAuthSecret, getSession } from "@/lib/auth";
import { getActiveCart, summarizeCart } from "@/lib/cart";
import { getStripeClient, isStripeConfigured } from "@/lib/stripe";
import { checkRateLimit, checkoutSchema, sanitizeText } from "@/lib/validation";
import { renderOrderConfirmationHtml, sendTransactionalEmail } from "@/lib/email";

function signSandboxToken(cartId: string, totalCents: number): string {
  return crypto
    .createHmac("sha256", getRawAuthSecret())
    .update(`${cartId}:${totalCents}`)
    .digest("hex");
}

function generateOrderNumber(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `SYRN-${ts}${rand}`;
}

export async function GET() {
  return NextResponse.json({
    stripeEnabled: isStripeConfigured(),
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || null,
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`checkout:${ip}`, 15, 60_000).allowed) {
    return NextResponse.json({ error: "Too many checkout attempts" }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const action = raw.action as "create_intent" | "confirm";
    const parsed = checkoutSchema.parse(raw.payload ?? raw);

    const cart = await getActiveCart(false);
    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: "Your shopping bag is empty" }, { status: 400 });
    }

    // Re-validate stock before payment
    for (const item of cart.items) {
      if (!item.variant.available || item.variant.inventoryQty < item.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${item.product.title} (${item.variant.colorName} / ${item.variant.sizeName}). Available: ${item.variant.inventoryQty}`,
          },
          { status: 409 }
        );
      }
    }

    const summary = await summarizeCart(cart, parsed.shippingMethod);
    const stripe = getStripeClient();

    if (action === "create_intent") {
      if (stripe && parsed.paymentMethod === "card") {
        const intent = await stripe.paymentIntents.create({
          amount: summary.totalCents,
          currency: "usd",
          receipt_email: parsed.email.trim().toLowerCase(),
          metadata: {
            cartId: cart.id,
            couponCode: summary.appliedCoupon?.code ?? "",
          },
        });
        return NextResponse.json({
          mode: "stripe",
          clientSecret: intent.client_secret,
          paymentIntentId: intent.id,
          summary,
        });
      }

      // Configurable sandbox payment token when Stripe keys are not set in env
      const sandboxId = `sbx_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
      const sandboxSignature = signSandboxToken(cart.id, summary.totalCents);
      return NextResponse.json({
        mode: "sandbox",
        paymentIntentId: sandboxId,
        sandboxSignature,
        summary,
      });
    }

    // action === "confirm"
    const paymentIntentId = String(raw.paymentIntentId || "");
    if (!paymentIntentId) {
      return NextResponse.json({ error: "Payment reference missing" }, { status: 400 });
    }

    let paymentProvider = "SANDBOX";
    if (paymentIntentId.startsWith("pi_")) {
      if (!stripe) {
        return NextResponse.json({ error: "Stripe is not configured on the server" }, { status: 500 });
      }
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status !== "succeeded" || intent.amount !== summary.totalCents) {
        return NextResponse.json({ error: "Payment verification failed" }, { status: 402 });
      }
      paymentProvider = "STRIPE";
    } else {
      if (isStripeConfigured() && process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Live payment verification required" }, { status: 403 });
      }
      const expectedSig = signSandboxToken(cart.id, summary.totalCents);
      if (raw.sandboxSignature !== expectedSig) {
        return NextResponse.json({ error: "Invalid payment verification signature" }, { status: 403 });
      }
    }

    const session = await getSession();
    const orderNumber = generateOrderNumber();

    const order = await prisma.$transaction(async (tx) => {
      // Lock/verify inventory and decrement atomically
      const affectedProductIds = new Set<string>();
      for (const item of cart.items) {
        const freshVariant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (!freshVariant || !freshVariant.available || freshVariant.inventoryQty < item.quantity) {
          throw new Error(`Out of stock: ${item.product.title} (${item.variant.colorName} / ${item.variant.sizeName})`);
        }
        const nextQty = freshVariant.inventoryQty - item.quantity;
        await tx.productVariant.update({
          where: { id: freshVariant.id },
          data: {
            inventoryQty: nextQty,
            available: nextQty > 0,
          },
        });
        affectedProductIds.add(item.productId);
      }

      for (const pid of affectedProductIds) {
        const agg = await tx.productVariant.aggregate({
          where: { productId: pid },
          _sum: { inventoryQty: true },
        });
        await tx.product.update({
          where: { id: pid },
          data: { totalStock: agg._sum.inventoryQty ?? 0 },
        });
      }

      if (summary.appliedCoupon) {
        await tx.coupon.update({
          where: { code: summary.appliedCoupon.code },
          data: { usedCount: { increment: 1 } },
        });
      }

      const billingAddr = parsed.billingSameAsShipping
        ? parsed.shippingAddress
        : parsed.billingAddress ?? parsed.shippingAddress;

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: session?.userId ?? null,
          email: parsed.email.trim().toLowerCase(),
          phone: sanitizeText(parsed.phone, 30),
          shippingAddressJson: parsed.shippingAddress as object,
          billingAddressJson: billingAddr as object,
          shippingMethod: parsed.shippingMethod,
          shippingCents: summary.shippingCents,
          discountCents: summary.discountCents,
          couponCode: summary.appliedCoupon?.code ?? null,
          taxCents: summary.taxCents,
          subtotalCents: summary.subtotalCents,
          totalCents: summary.totalCents,
          currency: "USD",
          paymentStatus: "PAID",
          paymentProvider,
          paymentIntentId,
          orderStatus: "PROCESSING",
          estimatedDelivery: parsed.shippingMethod === "express" ? "2–3 business days" : "4–6 business days",
          notes: parsed.notes ? sanitizeText(parsed.notes, 500) : null,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              sku: item.variant.sku,
              title: item.product.title,
              colorName: item.variant.colorName,
              sizeName: item.variant.sizeName,
              imageUrl:
                item.variant.cloudinaryUrl ||
                item.variant.imageUrl ||
                item.product.media[0]?.cloudinaryUrl ||
                item.product.media[0]?.url ||
                null,
              quantity: item.quantity,
              unitCents: item.variant.priceCents,
              totalCents: item.variant.priceCents * item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return created;
    });

    await sendTransactionalEmail({
      to: order.email,
      subject: `Order Confirmed ${order.orderNumber} — SYRN`,
      template: "order_confirmation",
      meta: { orderNumber: order.orderNumber, orderId: order.id },
      html: renderOrderConfirmationHtml(order),
    });

    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 400 }
    );
  }
}
