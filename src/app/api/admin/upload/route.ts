import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const isVideo = file.type.startsWith("video/");

    if (
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    ) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });

      const uploaded = await new Promise<{ secure_url: string; public_id: string; width?: number; height?: number }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "syrnstyle/uploads",
              resource_type: isVideo ? "video" : "image",
            },
            (err, result) => {
              if (err || !result) reject(err || new Error("Upload failed"));
              else resolve(result);
            }
          );
          stream.end(buffer);
        }
      );

      return NextResponse.json({
        url: uploaded.secure_url,
        cloudinaryUrl: uploaded.secure_url,
        cloudinaryPublicId: uploaded.public_id,
        mediaType: isVideo ? "VIDEO" : "IMAGE",
      });
    }

    // Local disk upload fallback under public/uploads
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    await fs.writeFile(path.join(uploadsDir, safeName), buffer);

    return NextResponse.json({
      url: `/uploads/${safeName}`,
      cloudinaryUrl: null,
      cloudinaryPublicId: null,
      mediaType: isVideo ? "VIDEO" : "IMAGE",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
