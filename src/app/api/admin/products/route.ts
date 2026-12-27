import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";

const createProductSchema = z.object({
  title: z.string().min(2).max(200),
  slug: z.string().optional(),
  description: z.string().min(2),
  productType: z.string().default("Bras"),
  category: z.string().default("bras"),
  eyebrowAesthetic: z.string().optional(),
  fabricComposition: z.string().optional(),
  careInstructions: z.string().optional(),
  fitNotes: z.string().optional(),
  basePriceCents: z.number().int().min(100),
  compareAtPriceCents: z.number().int().nullable().optional(),
  isBestseller: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  colorName: z.string().default("Black"),
  swatchHex: z.string().default("#302723"),
  sizeName: z.string().default("M"),
  sku: z.string().min(2),
  inventoryQty: z.number().int().min(0).default(15),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  collectionIds: z.array(z.string()).default([]),
});

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const pageSize = 25;

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { slug: { contains: q, mode: "insensitive" as const } },
          { styleNumber: { contains: q, mode: "insensitive" as const } },
          { variants: { some: { sku: { contains: q, mode: "insensitive" as const } } } },
        ],
      }
    : {};

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { updatedAt: "desc" },
      include: {
        colorways: true,
        variants: { orderBy: { position: "asc" } },
        media: { orderBy: { position: "asc" }, take: 8 },
        collections: { include: { collection: true } },
      },
    }),
  ]);

  return NextResponse.json({ total, page, pageSize, products });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = createProductSchema.parse(await req.json());
    const baseSlug = slugify(body.slug || body.title);
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${uniqueSuffix}` : baseSlug;

    const product = await prisma.product.create({
      data: {
        slug,
        sourceGroupKey: `admin:${slug}`,
        title: body.title,
        description: body.description,
        productType: body.productType,
        category: body.category,
        eyebrowAesthetic: body.eyebrowAesthetic || null,
        fabricComposition: body.fabricComposition || null,
        careInstructions: body.careInstructions || "Hand wash cold with gentle detergent. Lay flat to dry.",
        fitNotes: body.fitNotes || null,
        basePriceCents: body.basePriceCents,
        compareAtPriceCents: body.compareAtPriceCents ?? null,
        isBestseller: body.isBestseller,
        isNewArrival: body.isNewArrival,
        seoTitle: body.seoTitle || `${body.title} | SYRN`,
        seoDescription: body.seoDescription || body.description.slice(0, 155),
        totalStock: body.inventoryQty,
        colorways: {
          create: {
            sourceShopifyId: `admin-cw-${Date.now()}`,
            sourceHandle: slug,
            sourceTitle: `${body.title} - ${body.colorName}`,
            colorName: body.colorName,
            swatchHex: body.swatchHex,
            available: body.inventoryQty > 0,
            position: 0,
          },
        },
        collections: {
          create: body.collectionIds.map((cid, idx) => ({ collectionId: cid, position: idx })),
        },
      },
      include: { colorways: true },
    });

    const cw = product.colorways[0];
    await prisma.productVariant.create({
      data: {
        productId: product.id,
        colorwayId: cw.id,
        sourceVariantId: `admin-var-${Date.now()}`,
        sku: body.sku,
        title: `${body.colorName} / ${body.sizeName}`,
        colorName: body.colorName,
        sizeName: body.sizeName,
        priceCents: body.basePriceCents,
        compareAtPriceCents: body.compareAtPriceCents ?? null,
        inventoryQty: body.inventoryQty,
        available: body.inventoryQty > 0,
        imageUrl: body.imageUrl || null,
      },
    });

    if (body.imageUrl) {
      await prisma.productMedia.create({
        data: {
          productId: product.id,
          colorwayId: cw.id,
          mediaType: "IMAGE",
          role: "MAIN",
          url: body.imageUrl,
          altText: body.title,
          position: 0,
        },
      });
    }
    if (body.videoUrl) {
      await prisma.productMedia.create({
        data: {
          productId: product.id,
          colorwayId: cw.id,
          mediaType: "VIDEO",
          role: "DEMO_VIDEO",
          url: body.videoUrl,
          videoSourcesJson: [{ format: "mp4", mimeType: "video/mp4", url: body.videoUrl, height: 1080, width: 720 }],
          altText: `${body.title} video`,
          position: 1,
        },
      });
    }

    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 400 }
    );
  }
}
