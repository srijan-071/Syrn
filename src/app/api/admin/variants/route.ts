import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { parseBraSize } from "@/lib/format";

const createVariantSchema = z.object({
  productId: z.string().min(1),
  colorwayId: z.string().optional(),
  colorName: z.string().min(1),
  swatchHex: z.string().optional(),
  sizeName: z.string().min(1),
  sku: z.string().min(2),
  priceCents: z.number().int().min(100),
  compareAtPriceCents: z.number().int().nullable().optional(),
  inventoryQty: z.number().int().min(0),
  imageUrl: z.string().optional(),
});

const patchVariantSchema = z.object({
  id: z.string().min(1),
  sku: z.string().optional(),
  colorName: z.string().optional(),
  sizeName: z.string().optional(),
  priceCents: z.number().int().min(0).optional(),
  compareAtPriceCents: z.number().int().nullable().optional(),
  inventoryQty: z.number().int().min(0).optional(),
  available: z.boolean().optional(),
});

async function syncProductTotals(productId: string) {
  const agg = await prisma.productVariant.aggregate({
    where: { productId },
    _sum: { inventoryQty: true },
    _min: { priceCents: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      totalStock: agg._sum.inventoryQty ?? 0,
      ...(agg._min.priceCents ? { basePriceCents: agg._min.priceCents } : {}),
    },
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = createVariantSchema.parse(await req.json());
    let colorwayId = body.colorwayId;

    if (!colorwayId) {
      const existingCw = await prisma.productColorway.findFirst({
        where: { productId: body.productId, colorName: body.colorName },
      });
      if (existingCw) {
        colorwayId = existingCw.id;
      } else {
        const prod = await prisma.product.findUnique({ where: { id: body.productId } });
        if (!prod) return NextResponse.json({ error: "Product not found" }, { status: 404 });
        const cw = await prisma.productColorway.create({
          data: {
            productId: body.productId,
            sourceShopifyId: `admin-cw-${Date.now()}`,
            sourceHandle: `${prod.slug}-${Date.now().toString(36)}`,
            sourceTitle: `${prod.title} - ${body.colorName}`,
            colorName: body.colorName,
            swatchHex: body.swatchHex || "#302723",
            available: body.inventoryQty > 0,
          },
        });
        colorwayId = cw.id;
      }
    }

    const parsedBra = parseBraSize(body.sizeName);
    const variant = await prisma.productVariant.create({
      data: {
        productId: body.productId,
        colorwayId,
        sourceVariantId: `admin-var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sku: body.sku,
        title: `${body.colorName} / ${body.sizeName}`,
        colorName: body.colorName,
        sizeName: body.sizeName,
        bandSize: parsedBra?.band ?? null,
        cupSize: parsedBra?.cup ?? null,
        priceCents: body.priceCents,
        compareAtPriceCents: body.compareAtPriceCents ?? null,
        inventoryQty: body.inventoryQty,
        available: body.inventoryQty > 0,
        imageUrl: body.imageUrl || null,
      },
    });

    await syncProductTotals(body.productId);
    return NextResponse.json({ variant });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add variant" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = patchVariantSchema.parse(await req.json());
    const { id, ...fields } = body;
    const nextAvailable =
      fields.available !== undefined
        ? fields.available
        : fields.inventoryQty !== undefined
        ? fields.inventoryQty > 0
        : undefined;

    const variant = await prisma.productVariant.update({
      where: { id },
      data: {
        ...fields,
        ...(nextAvailable !== undefined ? { available: nextAvailable } : {}),
      },
    });
    await syncProductTotals(variant.productId);
    return NextResponse.json({ variant });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update variant" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Variant ID required" }, { status: 400 });

  const variant = await prisma.productVariant.delete({ where: { id } });
  await syncProductTotals(variant.productId);
  return NextResponse.json({ ok: true });
}
