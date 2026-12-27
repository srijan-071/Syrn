import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getStripeClient } from "@/lib/stripe";
import { sendTransactionalEmail } from "@/lib/email";

const patchOrderSchema = z.object({
  id: z.string().min(1),
  orderStatus: z.enum(["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]).optional(),
  trackingNumber: z.string().nullable().optional(),
  trackingCarrier: z.string().nullable().optional(),
  trackingUrl: z.string().nullable().optional(),
  estimatedDelivery: z.string().nullable().optional(),
  refundCents: z.number().int().min(1).optional(),
});

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const status = req.nextUrl.searchParams.get("status");
  const orders = await prisma.order.findMany({
    where: status ? { orderStatus: status as never } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true },
  });

  return NextResponse.json({ orders });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = patchOrderSchema.parse(await req.json());
    const existing = await prisma.order.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    let nextRefundedCents = existing.refundedCents;
    let nextPaymentStatus = body.paymentStatus ?? existing.paymentStatus;
    let nextOrderStatus = body.orderStatus ?? existing.orderStatus;

    if (body.refundCents) {
      const maxRefundable = existing.totalCents - existing.refundedCents;
      const refundAmount = Math.min(body.refundCents, maxRefundable);
      if (refundAmount <= 0) {
        return NextResponse.json({ error: "Order is already fully refunded" }, { status: 400 });
      }
      if (existing.paymentProvider === "STRIPE" && existing.paymentIntentId?.startsWith("pi_")) {
        const stripe = getStripeClient();
        if (stripe) {
          await stripe.refunds.create({
            payment_intent: existing.paymentIntentId,
            amount: refundAmount,
          });
        }
      }
      nextRefundedCents += refundAmount;
      nextPaymentStatus = nextRefundedCents >= existing.totalCents ? "REFUNDED" : "PARTIALLY_REFUNDED";
      if (nextRefundedCents >= existing.totalCents) {
        nextOrderStatus = "REFUNDED";
      }
    }

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        trackingNumber: body.trackingNumber !== undefined ? body.trackingNumber : existing.trackingNumber,
        trackingCarrier: body.trackingCarrier !== undefined ? body.trackingCarrier : existing.trackingCarrier,
        trackingUrl: body.trackingUrl !== undefined ? body.trackingUrl : existing.trackingUrl,
        estimatedDelivery: body.estimatedDelivery !== undefined ? body.estimatedDelivery : existing.estimatedDelivery,
        refundedCents: nextRefundedCents,
      },
      include: { items: true },
    });

    if (body.trackingNumber && body.trackingNumber !== existing.trackingNumber) {
      await sendTransactionalEmail({
        to: updated.email,
        subject: `Your SYRN Order ${updated.orderNumber} Has Shipped`,
        template: "shipping_update",
        html: `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:32px">
          <p style="letter-spacing:0.25em;font-size:11px;color:#642E3D">SYRN ATELIER</p>
          <h2 style="font-weight:400">Your pieces are on the way.</h2>
          <p style="font-family:sans-serif;font-size:14px">Order <strong>${updated.orderNumber}</strong> shipped via <strong>${updated.trackingCarrier || "Standard Courier"}</strong>. Tracking number: <strong>${updated.trackingNumber}</strong>.</p>
        </div>`,
      });
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order update failed" },
      { status: 400 }
    );
  }
}
