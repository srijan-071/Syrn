import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");

  if (!stripe || !webhookSecret || !sig) {
    return NextResponse.json({ error: "Webhook verification not configured" }, { status: 400 });
  }

  try {
    const rawBody = await req.text();
    const event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);

    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object;
      await prisma.order.updateMany({
        where: { paymentIntentId: pi.id },
        data: { paymentStatus: "PAID", orderStatus: "PROCESSING" },
      });
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object;
      if (typeof charge.payment_intent === "string") {
        await prisma.order.updateMany({
          where: { paymentIntentId: charge.payment_intent },
          data: {
            paymentStatus: charge.amount_refunded >= charge.amount ? "REFUNDED" : "PARTIALLY_REFUNDED",
            refundedCents: charge.amount_refunded,
          },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook signature failed" },
      { status: 400 }
    );
  }
}
