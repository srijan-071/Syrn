import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [
    revenueAgg,
    totalOrders,
    totalCustomers,
    totalProducts,
    totalVariants,
    lowStockVariants,
    recentOrders,
    emailLogs,
    subscribersCount,
    contactSubmissions,
    latestMigration,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] } },
      _sum: { totalCents: true, refundedCents: true },
    }),
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count(),
    prisma.productVariant.count(),
    prisma.productVariant.findMany({
      where: { inventoryQty: { lte: 5 } },
      orderBy: { inventoryQty: "asc" },
      take: 25,
      include: {
        product: { select: { id: true, slug: true, title: true } },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { items: true },
    }),
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.newsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
    prisma.contactSubmission.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.migrationReport.findFirst({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const grossRevenueCents = revenueAgg._sum.totalCents ?? 0;
  const refundedCents = revenueAgg._sum.refundedCents ?? 0;

  return NextResponse.json({
    metrics: {
      revenueCents: Math.max(0, grossRevenueCents - refundedCents),
      ordersCount: totalOrders,
      customersCount: totalCustomers,
      productsCount: totalProducts,
      variantsCount: totalVariants,
      subscribersCount,
    },
    lowStockVariants,
    recentOrders,
    emailLogs,
    contactSubmissions,
    latestMigration,
  });
}
