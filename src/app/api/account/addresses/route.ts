import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema, sanitizeText } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = addressSchema.parse(await req.json());
    if (body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.create({
      data: {
        userId: user.id,
        label: body.label ? sanitizeText(body.label, 60) : null,
        firstName: sanitizeText(body.firstName, 80),
        lastName: sanitizeText(body.lastName, 80),
        company: body.company ? sanitizeText(body.company, 120) : null,
        line1: sanitizeText(body.line1, 200),
        line2: body.line2 ? sanitizeText(body.line2, 200) : null,
        city: sanitizeText(body.city, 100),
        state: sanitizeText(body.state, 100),
        postalCode: sanitizeText(body.postalCode, 30),
        country: sanitizeText(body.country, 80),
        phone: body.phone ? sanitizeText(body.phone, 30) : null,
        isDefault: Boolean(body.isDefault),
      },
    });
    return NextResponse.json({ address });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid address" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Address ID required" }, { status: 400 });

  await prisma.address.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
