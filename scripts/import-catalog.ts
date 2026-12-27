import fs from "fs";
import path from "path";
import { PrismaClient, CollectionGroup, MediaRole, MediaType, RelationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const dataDir = path.join(process.cwd(), "data", "migration");
  const catalog = JSON.parse(fs.readFileSync(path.join(dataDir, "catalog.json"), "utf-8"));
  const siteContent = JSON.parse(fs.readFileSync(path.join(dataDir, "site-content.json"), "utf-8"));
  const manifest = JSON.parse(fs.readFileSync(path.join(dataDir, "media-manifest.json"), "utf-8"));

  console.log("Starting PostgreSQL catalog migration...");
  const failedImports: Array<{ entity: string; identifier: string; error: string }> = [];

  // 1. Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      brandName: "SYRN",
      domain: "syrnstyle.shop",
      announcementMessages: [
        "Complimentary US shipping on orders over $75",
        "Engineered in up to 44 bra sizes — Find your bespoke fit",
        "Explore Comfy, Romantic, Seductress & Playful collections",
      ],
      freeShippingCents: 7500,
      standardShippingCents: 800,
      expressShippingCents: 2200,
      taxRateBps: 825,
      defaultSeoTitle: "SYRN — Elevated Lingerie, Bras & Loungewear | syrnstyle.shop",
      defaultSeoDescription:
        "Discover SYRN luxury intimates, 44-size engineered bras, lace bodysuits, corsets, matching sets, and loungewear.",
      socialLinksJson: {
        instagram: "https://instagram.com/syrn",
        tiktok: "https://tiktok.com/@syrn",
        pinterest: "https://pinterest.com/syrn",
      },
      contactEmail: "concierge@syrnstyle.shop",
    },
    update: {},
  });

  // 2. Seed Admin User (only when ADMIN_SEED_EMAIL & ADMIN_SEED_PASSWORD are set) + Coupons
  const adminEmail = process.env.ADMIN_SEED_EMAIL;
  const adminPass = process.env.ADMIN_SEED_PASSWORD;
  if (adminEmail && adminPass) {
    await prisma.user.upsert({
      where: { email: adminEmail },
      create: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPass, 12),
        firstName: "SYRN",
        lastName: "Admin",
        role: "ADMIN",
        emailVerified: true,
      },
      update: { role: "ADMIN" },
    });
  } else {
    console.warn("Skipping admin user seed: set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in .env.");
  }

  await prisma.coupon.upsert({
    where: { code: "WELCOME15" },
    create: {
      code: "WELCOME15",
      description: "15% off your first SYRN order",
      discountType: "PERCENTAGE",
      discountValue: 15,
      minSubtotalCents: 5000,
      isActive: true,
    },
    update: {},
  });

  await prisma.coupon.upsert({
    where: { code: "ATELIER20" },
    create: {
      code: "ATELIER20",
      description: "$20 off orders $125+",
      discountType: "FIXED",
      discountValue: 2000,
      minSubtotalCents: 12500,
      isActive: true,
    },
    update: {},
  });

  // 3. Upsert Collections
  const collectionMap = new Map<string, string>();
  for (const c of catalog.collections) {
    try {
      const saved = await prisma.collection.upsert({
        where: { handle: c.handle },
        create: {
          handle: c.handle,
          sourceShopifyId: c.sourceShopifyId,
          title: c.title,
          description: c.description || null,
          descriptionHtml: c.descriptionHtml || null,
          imageUrl: c.imageUrl || null,
          seoTitle: c.seoTitle || null,
          seoDescription: c.seoDescription || null,
          collectionGroup: (c.collectionGroup as CollectionGroup) || "CURATED",
          isFeatured: Boolean(c.isFeatured),
          displayOrder: c.displayOrder ?? 0,
        },
        update: {
          title: c.title,
          description: c.description || null,
          imageUrl: c.imageUrl || null,
          seoTitle: c.seoTitle || null,
          seoDescription: c.seoDescription || null,
          collectionGroup: (c.collectionGroup as CollectionGroup) || "CURATED",
          isFeatured: Boolean(c.isFeatured),
          displayOrder: c.displayOrder ?? 0,
        },
      });
      collectionMap.set(c.handle, saved.id);
    } catch (err) {
      failedImports.push({
        entity: "collection",
        identifier: c.handle,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  console.log(`Collections synced: ${collectionMap.size}`);

  // 4. Upsert Products, Colorways, Variants, Media, Collection links
  const slugToProductId = new Map<string, string>();
  for (let idx = 0; idx < catalog.products.length; idx++) {
    const p = catalog.products[idx];
    try {
      const product = await prisma.product.upsert({
        where: { sourceGroupKey: p.sourceGroupKey },
        create: {
          slug: p.slug,
          sourceGroupKey: p.sourceGroupKey,
          styleNumber: p.styleNumber,
          title: p.title,
          subtitle: p.subtitle,
          description: p.description,
          descriptionHtml: p.descriptionHtml,
          productType: p.productType,
          category: p.category,
          vendor: p.vendor,
          tags: p.tags,
          eyebrowAesthetic: p.eyebrowAesthetic,
          eyebrowCollection: p.eyebrowCollection,
          occasionTags: p.occasionTags,
          fabricComposition: p.fabricComposition,
          careInstructions: p.careInstructions,
          fitNotes: p.fitNotes,
          detailsJson: p.detailsJson,
          specificationsJson: p.specificationsJson,
          sizeGuideType: p.sizeGuideType,
          isSet: Boolean(p.isSet),
          setDataJson: p.setDataJson,
          basePriceCents: p.basePriceCents,
          compareAtPriceCents: p.compareAtPriceCents,
          isBestseller: Boolean(p.isBestseller),
          isNewArrival: Boolean(p.isNewArrival),
          isFeatured: Boolean(p.isFeatured),
          status: "ACTIVE",
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          canonicalUrl: `/products/${p.slug}`,
          totalStock: p.totalStock,
        },
        update: {
          title: p.title,
          subtitle: p.subtitle,
          description: p.description,
          descriptionHtml: p.descriptionHtml,
          productType: p.productType,
          category: p.category,
          tags: p.tags,
          eyebrowAesthetic: p.eyebrowAesthetic,
          eyebrowCollection: p.eyebrowCollection,
          occasionTags: p.occasionTags,
          fabricComposition: p.fabricComposition,
          careInstructions: p.careInstructions,
          fitNotes: p.fitNotes,
          detailsJson: p.detailsJson,
          specificationsJson: p.specificationsJson,
          sizeGuideType: p.sizeGuideType,
          isSet: Boolean(p.isSet),
          setDataJson: p.setDataJson,
          basePriceCents: p.basePriceCents,
          compareAtPriceCents: p.compareAtPriceCents,
          isBestseller: Boolean(p.isBestseller),
          isNewArrival: Boolean(p.isNewArrival),
          isFeatured: Boolean(p.isFeatured),
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          totalStock: p.totalStock,
        },
      });
      slugToProductId.set(p.slug, product.id);

      // Clear and recreate child colorways/variants/media/collections cleanly for deterministic idempotent migration
      await prisma.productMedia.deleteMany({ where: { productId: product.id } });
      await prisma.productVariant.deleteMany({ where: { productId: product.id } });
      await prisma.productColorway.deleteMany({ where: { productId: product.id } });
      await prisma.productCollection.deleteMany({ where: { productId: product.id } });

      const cwHandleToId = new Map<string, string>();
      for (const cw of p.colorways) {
        const createdCw = await prisma.productColorway.create({
          data: {
            productId: product.id,
            sourceShopifyId: cw.sourceShopifyId,
            sourceHandle: cw.sourceHandle,
            sourceTitle: cw.sourceTitle,
            colorName: cw.colorName,
            colorCode: cw.colorCode,
            swatchHex: cw.swatchHex,
            swatchImageUrl: cw.swatchImageUrl,
            swatchGroups: cw.swatchGroups ?? [],
            available: Boolean(cw.available),
            position: cw.position ?? 0,
            seoTitle: cw.seoTitle,
            seoDescription: cw.seoDescription,
          },
        });
        cwHandleToId.set(cw.sourceHandle, createdCw.id);
      }

      if (p.variants.length > 0) {
        await prisma.productVariant.createMany({
          data: p.variants.map((v: Record<string, unknown>) => ({
            productId: product.id,
            colorwayId: cwHandleToId.get(String(v.sourceHandle))!,
            sourceVariantId: String(v.sourceVariantId),
            sku: String(v.sku),
            barcode: v.barcode ? String(v.barcode) : null,
            title: String(v.title),
            colorName: String(v.colorName),
            sizeName: String(v.sizeName),
            bandSize: v.bandSize ? String(v.bandSize) : null,
            cupSize: v.cupSize ? String(v.cupSize) : null,
            priceCents: Number(v.priceCents),
            compareAtPriceCents: v.compareAtPriceCents ? Number(v.compareAtPriceCents) : null,
            inventoryQty: Number(v.inventoryQty),
            available: Boolean(v.available),
            position: Number(v.position ?? 0),
            imageUrl: v.imageUrl ? String(v.imageUrl) : null,
            weightGrams: v.weightGrams ? Number(v.weightGrams) : null,
          })),
        });
      }

      if (p.media.length > 0) {
        await prisma.productMedia.createMany({
          data: p.media.map((m: Record<string, unknown>) => ({
            productId: product.id,
            colorwayId: cwHandleToId.get(String(m.sourceHandle)) || null,
            sourceMediaId: m.sourceMediaId ? String(m.sourceMediaId) : null,
            mediaType: (m.mediaType as MediaType) || "IMAGE",
            role: (m.role as MediaRole) || "GALLERY",
            url: String(m.url),
            previewImageUrl: m.previewImageUrl ? String(m.previewImageUrl) : null,
            videoSourcesJson: (m.videoSourcesJson as object) ?? undefined,
            altText: m.altText ? String(m.altText) : null,
            width: m.width ? Number(m.width) : null,
            height: m.height ? Number(m.height) : null,
            aspectRatio: m.aspectRatio ? Number(m.aspectRatio) : null,
            position: Number(m.position ?? 0),
          })),
        });
      }

      const collLinks = (p.collectionHandles || [])
        .map((ch: { handle: string; position: number }) => ({
          productId: product.id,
          collectionId: collectionMap.get(ch.handle),
          position: ch.position,
        }))
        .filter((x: { collectionId?: string }) => Boolean(x.collectionId));

      if (collLinks.length > 0) {
        await prisma.productCollection.createMany({
          data: collLinks,
          skipDuplicates: true,
        });
      }

      if ((idx + 1) % 25 === 0 || idx + 1 === catalog.products.length) {
        console.log(`Imported products: ${idx + 1}/${catalog.products.length}`);
      }
    } catch (err) {
      failedImports.push({
        entity: "product",
        identifier: p.slug,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 5. Related Products
  await prisma.relatedProduct.deleteMany({});
  for (const rel of catalog.relations || []) {
    const pid = slugToProductId.get(rel.fromSlug);
    const rid = slugToProductId.get(rel.toSlug);
    if (pid && rid && pid !== rid) {
      await prisma.relatedProduct.upsert({
        where: {
          productId_relatedProductId_relationType: {
            productId: pid,
            relatedProductId: rid,
            relationType: (rel.type as RelationType) || "MATCHING_SET",
          },
        },
        create: {
          productId: pid,
          relatedProductId: rid,
          relationType: (rel.type as RelationType) || "MATCHING_SET",
        },
        update: {},
      });
    }
  }

  // 6. Seed Site Banners & CMS Pages
  await prisma.siteBanner.deleteMany({});
  for (const b of siteContent.banners || []) {
    await prisma.siteBanner.create({
      data: {
        slot: b.slot,
        title: b.title,
        subtitle: b.subtitle || null,
        eyebrow: b.eyebrow || null,
        ctaLabel: b.ctaLabel || null,
        ctaHref: b.ctaHref || null,
        secondaryLabel: b.secondaryLabel || null,
        secondaryHref: b.secondaryHref || null,
        desktopImgUrl: b.desktopImgUrl,
        mobileImgUrl: b.mobileImgUrl || null,
        videoUrl: b.videoUrl || null,
        position: b.position ?? 0,
        isActive: true,
      },
    });
  }

  for (const [slug, pageObj] of Object.entries(siteContent.pages || {})) {
    const pg = pageObj as Record<string, unknown>;
    await prisma.sitePage.upsert({
      where: { slug },
      create: {
        slug,
        title: String(pg.title || slug),
        seoTitle: String(pg.seoTitle || pg.title || slug),
        seoDescription: String(pg.seoDescription || ""),
        contentHtml: String(pg.contentHtml || ""),
        contentJson: pg as object,
        isPublished: true,
      },
      update: {
        title: String(pg.title || slug),
        seoTitle: String(pg.seoTitle || pg.title || slug),
        seoDescription: String(pg.seoDescription || ""),
        contentHtml: String(pg.contentHtml || ""),
        contentJson: pg as object,
      },
    });
  }

  // 7. Reconcile Source vs Destination Counts & Write Migration Report
  const [dbProducts, dbColorways, dbVariants, dbImages, dbVideos, dbMissingDesc] = await Promise.all([
    prisma.product.count(),
    prisma.productColorway.count(),
    prisma.productVariant.count(),
    prisma.productMedia.count({ where: { mediaType: "IMAGE" } }),
    prisma.productMedia.count({ where: { mediaType: "VIDEO" } }),
    prisma.product.count({ where: { description: "" } }),
  ]);

  const src = catalog.sourceStats;
  const missingVariantsCount = Math.max(0, src.sourceVariants - dbVariants);
  const missingImagesCount = Math.max(0, src.sourceImages - dbImages);
  const missingVideosCount = Math.max(0, src.sourceVideos - dbVideos);

  const reportPayload = {
    sourceDomain: "syrn.com",
    generatedAt: new Date().toISOString(),
    totalSourceProducts: src.sourceProducts,
    importedCanonicalProducts: dbProducts,
    importedColorways: dbColorways,
    totalSourceVariants: src.sourceVariants,
    importedVariants: dbVariants,
    totalSourceImages: src.sourceImages,
    importedImages: dbImages,
    totalSourceVideos: src.sourceVideos,
    importedVideos: dbVideos,
    missingImagesCount,
    missingVideosCount,
    missingVariantsCount,
    missingDescriptionsCount: Math.max(src.missingDescriptions, dbMissingDesc),
    failedImportsCount: failedImports.length,
    rawSourceImages: src.rawSourceImages ?? src.sourceImages,
    rawSourceVideos: src.rawSourceVideos ?? src.sourceVideos,
    filteredCrossColorImages: src.filteredCrossColorImages ?? 0,
    filteredCrossColorVideos: src.filteredCrossColorVideos ?? 0,
    htmlScrapedCount: src.htmlScrapedCount,
    htmlErrorsCount: src.htmlErrorsCount,
    manifestTotalAssets: manifest.totalAssets,
    discrepancies: failedImports,
  };

  await prisma.migrationReport.create({
    data: {
      sourceDomain: "syrn.com",
      totalSourceProducts: reportPayload.totalSourceProducts,
      importedCanonicalProducts: reportPayload.importedCanonicalProducts,
      importedColorways: reportPayload.importedColorways,
      totalSourceVariants: reportPayload.totalSourceVariants,
      importedVariants: reportPayload.importedVariants,
      totalSourceImages: reportPayload.totalSourceImages,
      importedImages: reportPayload.importedImages,
      totalSourceVideos: reportPayload.totalSourceVideos,
      importedVideos: reportPayload.importedVideos,
      missingImagesCount: reportPayload.missingImagesCount,
      missingVideosCount: reportPayload.missingVideosCount,
      missingVariantsCount: reportPayload.missingVariantsCount,
      missingDescriptionsCount: reportPayload.missingDescriptionsCount,
      failedImportsCount: reportPayload.failedImportsCount,
      discrepanciesJson: failedImports as object,
      summaryJson: reportPayload as object,
    },
  });

  fs.writeFileSync(path.join(dataDir, "migration-report.json"), JSON.stringify(reportPayload, null, 2));

  const md = `# SYRN Catalog Migration Report

**Source:** https://syrn.com/  
**Target:** https://syrnstyle.shop/  
**Timestamp:** ${reportPayload.generatedAt}

| Metric | Source (syrn.com) | Destination (PostgreSQL) | Delta / Missing |
|---|---:|---:|---:|
| Source Product Listings / Colorways | ${reportPayload.totalSourceProducts} | ${reportPayload.importedColorways} colorways (${reportPayload.importedCanonicalProducts} canonical styles) | ${reportPayload.totalSourceProducts - reportPayload.importedColorways} |
| Product Variants (SKUs) | ${reportPayload.totalSourceVariants} | ${reportPayload.importedVariants} | ${reportPayload.missingVariantsCount} |
| Product Images | ${reportPayload.totalSourceImages} | ${reportPayload.importedImages} | ${reportPayload.missingImagesCount} |
| Product Videos | ${reportPayload.totalSourceVideos} | ${reportPayload.importedVideos} | ${reportPayload.missingVideosCount} |
| Missing Descriptions | ${src.missingDescriptions} | ${reportPayload.missingDescriptionsCount} | 0 |
| Failed Imports | — | ${reportPayload.failedImportsCount} | ${reportPayload.failedImportsCount} |

- **Collections imported:** ${collectionMap.size}
- **HTML specification pages enriched:** ${src.htmlScrapedCount} (errors: ${src.htmlErrorsCount})
- **Cross-colorway gallery duplicates deduplicated per shade:** ${reportPayload.filteredCrossColorImages} images, ${reportPayload.filteredCrossColorVideos} videos (from ${reportPayload.rawSourceImages} raw image entries & ${reportPayload.rawSourceVideos} raw video entries)
- **Media manifest assets mapped:** ${manifest.totalAssets}
`;
  fs.writeFileSync(path.join(dataDir, "MIGRATION_REPORT.md"), md);
  console.log("Migration complete! Report written to data/migration/migration-report.json & MIGRATION_REPORT.md");
  console.log(reportPayload);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
