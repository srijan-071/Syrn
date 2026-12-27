import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";

const schema = z.object({
  id: z.string().optional(),
  handle: z.string().optional(),
  title: z.string().min(2),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  collectionGroup: z.enum(["AESTHETIC", "CATEGORY", "OCCASION", "DROP", "CURATED"]).default("CURATED"),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const collections = await prisma.collection.findMany({
    orderBy: [{ displayOrder: "asc" }, { title: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ collections });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = schema.parse(await req.json());
    const handle = slugify(body.handle || body.title);
    const collection = await prisma.collection.create({
      data: {
        handle,
        title: body.title,
        description: body.description || null,
        imageUrl: body.imageUrl || null,
        seoTitle: body.seoTitle || `${body.title} | SYRN`,
        seoDescription: body.seoDescription || body.description || null,
        collectionGroup: body.collectionGroup,
        isFeatured: body.isFeatured,
        displayOrder: body.displayOrder,
      },
    });
    return NextResponse.json({ collection });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const { id, ...fields } = body;
  const collection = await prisma.collection.update({ where: { id }, data: fields });
  return NextResponse.json({ collection });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await prisma.collection.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
