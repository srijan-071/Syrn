import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.log(
      "Cloudinary credentials are not configured in .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET). Skipping remote upload; authorized Shopify CDN media remains active with Next.js AVIF/WebP optimization."
    );
    return;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  const mediaItems = await prisma.productMedia.findMany({
    where: { cloudinaryUrl: null },
    take: 500,
  });

  console.log(`Syncing ${mediaItems.length} media assets to Cloudinary...`);
  let synced = 0;
  let failed = 0;

  for (const item of mediaItems) {
    try {
      const res = await cloudinary.uploader.upload(item.url, {
        folder: `syrnstyle/products/${item.productId}`,
        resource_type: item.mediaType === "VIDEO" ? "video" : "image",
        overwrite: false,
      });
      await prisma.productMedia.update({
        where: { id: item.id },
        data: {
          cloudinaryUrl: res.secure_url,
          cloudinaryPublicId: res.public_id,
        },
      });
      synced += 1;
    } catch (err) {
      failed += 1;
      console.error(`Failed asset ${item.id}:`, err instanceof Error ? err.message : err);
    }
  }

  console.log(`Cloudinary sync finished. Synced=${synced}, Failed=${failed}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
