import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/validation";
import { sendTransactionalEmail } from "@/lib/email";

const schema = z.object({ email: z.string().email().max(255) });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`forgot:${ip}`, 5, 60_000).allowed) {
    return NextResponse.json({ error: "Please wait before requesting another reset" }, { status: 429 });
  }

  try {
    const { email } = schema.parse(await req.json());
    const normalized = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalized } });

    if (user) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt },
      });

      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const resetUrl = `${baseUrl}/account?resetToken=${rawToken}`;
      await sendTransactionalEmail({
        to: user.email,
        subject: "Reset your SYRN password",
        template: "password_reset",
        meta: { resetUrl },
        html: `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#302723;padding:32px">
          <p style="letter-spacing:0.25em;font-size:11px;color:#642E3D">SYRN</p>
          <h2 style="font-weight:400">Password Reset Request</h2>
          <p style="font-family:sans-serif;font-size:14px">Click below within 60 minutes to choose a new password:</p>
          <p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#302723;color:#F8F5F0;text-decoration:none;font-family:sans-serif;font-size:13px">Reset Password</a></p>
        </div>`,
      });
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, reset instructions have been sent.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }
}
