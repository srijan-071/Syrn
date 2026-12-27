import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  productType: z.string().optional(),
  category: z.string().optional(),
  eyebrowAesthetic: z.string().nullable().optional(),
  fabricComposition: z.string().nullable().optional(),
  careInstructions: z.string().nullable().optional(),
  fitNotes: z.string().nullable().optional(),
  basePriceCents: z.number().int().min(0).optional(),
  compareAtPriceCents: z.number().int().nullable().optional(),
  isBestseller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
  collectionIds: z.array(z.string()).optional(),
  newImageUrl: z.string().optional(),
  newVideoUrl: z.string().optional(),
  targetColorwayId: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      colorways: true,
      variants: { orderBy: { position: "asc" } },
      media: { orderBy: { position: "asc" } },
      collections: true,
    },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;

  try {
    const body = updateSchema.parse(await req.json());
    const { collectionIds, newImageUrl, newVideoUrl, targetColorwayId, ...fields } = body;

    const product = await prisma.product.update({
      where: { id },
      data: fields,
    });

    if (collectionIds) {
      await prisma.productCollection.deleteMany({ where: { productId: id } });
      if (collectionIds.length > 0) {
        await prisma.productCollection.createMany({
          data: collectionIds.map((cid, idx) => ({ productId: id, collectionId: cid, position: idx })),
        });
      }
    }

    if (newImageUrl) {
      const count = await prisma.productMedia.count({ where: { productId: id } });
      await prisma.productMedia.create({
        data: {
          productId: id,
          colorwayId: targetColorwayId || null,
          mediaType: "IMAGE",
          role: "GALLERY",
          url: newImageUrl,
          altText: product.title,
          position: count,
        },
      });
    }

    if (newVideoUrl) {
      const count = await prisma.productMedia.count({ where: { productId: id } });
      await prisma.productMedia.create({
        data: {
          productId: id,
          colorwayId: targetColorwayId || null,
          mediaType: "VIDEO",
          role: "DEMO_VIDEO",
          url: newVideoUrl,
          videoSourcesJson: [{ format: "mp4", mimeType: "video/mp4", url: newVideoUrl, height: 1080, width: 720 }],
          altText: `${product.title} video`,
          position: count,
        },
      });
    }

    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
