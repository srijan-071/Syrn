import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, sanitizeText } from "@/lib/validation";
import { sendTransactionalEmail } from "@/lib/email";

const subSchema = z.object({
  email: z.string().email().max(255),
  source: z.string().max(60).default("footer"),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`newsletter:${ip}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: "Please wait before subscribing again" }, { status: 429 });
  }

  try {
    const body = subSchema.parse(await req.json());
    const email = body.email.trim().toLowerCase();
    const source = sanitizeText(body.source, 60);

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email, source, status: "SUBSCRIBED" },
      update: { status: "SUBSCRIBED", source },
    });

    await sendTransactionalEmail({
      to: email,
      subject: "Welcome to the SYRN Atelier List",
      template: "newsletter_welcome",
      html: `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:32px;max-width:560px;margin:0 auto">
        <p style="letter-spacing:0.25em;font-size:11px;color:#642E3D">SYRN ATELIER</p>
        <h1 style="font-weight:400;font-size:26px">You are on the list.</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6">Enjoy early access to limited capsules, fit guides, and private seasonal drops at syrnstyle.shop.</p>
      </div>`,
    });

    return NextResponse.json({ subscribed: true, email: subscriber.email });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid email" },
      { status: 400 }
    );
  }
}
