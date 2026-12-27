import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, sanitizeText } from "@/lib/validation";
import { sendTransactionalEmail } from "@/lib/email";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  orderRef: z.string().max(40).optional(),
  topic: z.string().max(80).default("General Inquiry"),
  message: z.string().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`contact:${ip}`, 8, 60_000).allowed) {
    return NextResponse.json({ error: "Too many messages submitted" }, { status: 429 });
  }

  try {
    const body = contactSchema.parse(await req.json());
    const ticket = await prisma.contactSubmission.create({
      data: {
        name: sanitizeText(body.name, 100),
        email: body.email.trim().toLowerCase(),
        orderRef: body.orderRef ? sanitizeText(body.orderRef, 40) : null,
        topic: sanitizeText(body.topic, 80),
        message: sanitizeText(body.message, 2000),
      },
    });

    await sendTransactionalEmail({
      to: ticket.email,
      subject: `We received your inquiry (${ticket.topic}) — SYRN Concierge`,
      template: "contact_confirmation",
      html: `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:32px">
        <p style="letter-spacing:0.25em;font-size:11px;color:#642E3D">SYRN CONCIERGE</p>
        <h2 style="font-weight:400">Thank you, ${ticket.name}.</h2>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6">Our client concierge team has received your message regarding <strong>${ticket.topic}</strong> and will reply within 1 business day.</p>
      </div>`,
    });

    return NextResponse.json({ id: ticket.id, status: "received" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid contact submission" },
      { status: 400 }
    );
  }
}
