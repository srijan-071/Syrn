import nodemailer from "nodemailer";
import { prisma } from "./prisma";

interface SendEmailInput {
  to: string;
  subject: string;
  template: string;
  html: string;
  meta?: Record<string, unknown>;
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{ status: string }> {
  const from = process.env.EMAIL_FROM || "SYRN Atelier <concierge@syrnstyle.shop>";
  let status = "OUTBOX_LOCAL";

  try {
    if (process.env.RESEND_API_KEY) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
        }),
      });
      status = res.ok ? "SENT_RESEND" : `FAILED_RESEND_${res.status}`;
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      });
      status = "SENT_SMTP";
    }
  } catch (err) {
    console.error("[email] delivery error:", err);
    status = "FAILED_FALLBACK_OUTBOX";
  }

  await prisma.emailLog.create({
    data: {
      toEmail: input.to,
      subject: input.subject,
      template: input.template,
      htmlBody: input.html,
      status,
      metaJson: (input.meta ?? {}) as object,
    },
  });

  return { status };
}

export function renderOrderConfirmationHtml(order: {
  orderNumber: string;
  email: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  discountCents: number;
  totalCents: number;
  items: { title: string; colorName: string; sizeName: string; quantity: number; totalCents: number }[];
}): string {
  const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #E8DDD2">${i.title} — ${i.colorName} / ${i.sizeName} × ${i.quantity}</td><td style="padding:10px 0;border-bottom:1px solid #E8DDD2;text-align:right">${fmt(i.totalCents)}</td></tr>`
    )
    .join("");
  return `
    <div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:36px;max-width:600px;margin:0 auto">
      <p style="letter-spacing:0.25em;font-size:11px;text-transform:uppercase;color:#642E3D;margin:0 0 8px">SYRN ATELIER</p>
      <h1 style="font-weight:400;font-size:28px;margin:0 0 16px">Your order is confirmed</h1>
      <p style="font-family:sans-serif;font-size:14px;line-height:1.6">Thank you for shopping with SYRN. Order <strong>${order.orderNumber}</strong> is now being prepared.</p>
      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin:24px 0">${rows}</table>
      <div style="font-family:sans-serif;font-size:13px;line-height:1.8;border-top:1px solid #302723;padding-top:12px">
        <div>Subtotal: <strong>${fmt(order.subtotalCents)}</strong></div>
        ${order.discountCents > 0 ? `<div>Discount: <strong>-${fmt(order.discountCents)}</strong></div>` : ""}
        <div>Shipping: <strong>${order.shippingCents === 0 ? "Complimentary" : fmt(order.shippingCents)}</strong></div>
        <div>Estimated Tax: <strong>${fmt(order.taxCents)}</strong></div>
        <div style="font-size:16px;margin-top:8px">Total: <strong>${fmt(order.totalCents)}</strong></div>
      </div>
    </div>
  `;
}
