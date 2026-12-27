import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/catalog";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [settings, pages, subscribers, migrationReport] = await Promise.all([
    getSiteSettings(),
    prisma.sitePage.findMany({ orderBy: { slug: "asc" } }),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.migrationReport.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({ settings, pages, subscribers, migrationReport });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (body.type === "settings") {
    const {
      brandName,
      domain,
      announcementMessages,
      freeShippingCents,
      standardShippingCents,
      expressShippingCents,
      taxRateBps,
      defaultSeoTitle,
      defaultSeoDescription,
      contactEmail,
    } = body.data;

    const settings = await prisma.siteSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        brandName: brandName || "SYRN",
        domain: domain || "syrnstyle.shop",
        announcementMessages: announcementMessages || [],
        freeShippingCents: Number(freeShippingCents ?? 7500),
        standardShippingCents: Number(standardShippingCents ?? 800),
        expressShippingCents: Number(expressShippingCents ?? 2200),
        taxRateBps: Number(taxRateBps ?? 825),
        defaultSeoTitle: defaultSeoTitle || "SYRN — syrnstyle.shop",
        defaultSeoDescription: defaultSeoDescription || "",
        contactEmail: contactEmail || "concierge@syrnstyle.shop",
      },
      update: {
        brandName,
        domain,
        announcementMessages,
        freeShippingCents: Number(freeShippingCents),
        standardShippingCents: Number(standardShippingCents),
        expressShippingCents: Number(expressShippingCents),
        taxRateBps: Number(taxRateBps),
        defaultSeoTitle,
        defaultSeoDescription,
        contactEmail,
      },
    });
    return NextResponse.json({ settings });
  }

  if (body.type === "page") {
    const { slug, title, seoTitle, seoDescription, contentHtml, isPublished } = body.data;
    const page = await prisma.sitePage.upsert({
      where: { slug },
      create: { slug, title, seoTitle, seoDescription, contentHtml, isPublished: Boolean(isPublished ?? true) },
      update: { title, seoTitle, seoDescription, contentHtml, isPublished },
    });
    return NextResponse.json({ page });
  }

  return NextResponse.json({ error: "Unsupported content update type" }, { status: 400 });
}
