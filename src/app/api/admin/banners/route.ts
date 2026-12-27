import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const bannerSchema = z.object({
  id: z.string().optional(),
  slot: z.string().min(2),
  title: z.string().min(1),
  subtitle: z.string().nullable().optional(),
  eyebrow: z.string().nullable().optional(),
  ctaLabel: z.string().nullable().optional(),
  ctaHref: z.string().nullable().optional(),
  secondaryLabel: z.string().nullable().optional(),
  secondaryHref: z.string().nullable().optional(),
  desktopImgUrl: z.string().min(1),
  mobileImgUrl: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
  position: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const banners = await prisma.siteBanner.findMany({ orderBy: [{ slot: "asc" }, { position: "asc" }] });
  return NextResponse.json({ banners });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = bannerSchema.parse(await req.json());
    const banner = await prisma.siteBanner.create({ data: body });
    return NextResponse.json({ banner });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Invalid banner" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const { id, ...fields } = body;
  const banner = await prisma.siteBanner.update({ where: { id }, data: fields });
  return NextResponse.json({ banner });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await prisma.siteBanner.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
