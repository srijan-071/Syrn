import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlugOrHandle, getStaticRouteHandles } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { getOptimizedImageUrl } from "@/lib/media";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStaticRouteHandles().products.map((slug) => ({ slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await getProductBySlugOrHandle(slug);
  if (!resolved) return { title: "Product Not Found" };

  const { product } = resolved;
  const primaryImg = product.media.find((m) => m.mediaType === "IMAGE");
  const ogImg = primaryImg
    ? getOptimizedImageUrl(primaryImg.url, primaryImg.cloudinaryUrl, primaryImg.cloudinaryPublicId, 1200)
    : undefined;

  const title = (product.seoTitle || product.title).replace(/\s*[|–-]\s*SYRN$/i, "").trim();
  const description = product.seoDescription || product.description.slice(0, 158);

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `https://syrnstyle.shop/products/${product.slug}`,
      ...(ogImg ? { images: [ogImg] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImg ? { images: [ogImg] } : {}),
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const resolved = await getProductBySlugOrHandle(slug);
  if (!resolved) notFound();

  const { product, initialColorwayId, relatedProducts } = resolved;
  const primaryImg = product.media.find((m) => m.mediaType === "IMAGE");
  const imageUrl = primaryImg
    ? getOptimizedImageUrl(primaryImg.url, primaryImg.cloudinaryUrl, primaryImg.cloudinaryPublicId, 1200)
    : undefined;

  const productLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.variants[0]?.sku || product.styleNumber || product.slug,
    brand: { "@type": "Brand", name: "SYRN" },
    ...(imageUrl ? { image: [imageUrl] } : {}),
    offers: product.variants.slice(0, 50).map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      priceCurrency: "USD",
      price: (v.priceCents / 100).toFixed(2),
      availability:
        v.available && v.inventoryQty > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `https://syrnstyle.shop/products/${product.slug}`,
    })),
    // Only emit AggregateRating when genuine reviews exist
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.avgRating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://syrnstyle.shop/" },
      {
        "@type": "ListItem",
        position: 2,
        name: product.collections[0]?.collection.title || product.productType,
        item: `https://syrnstyle.shop/collections/${
          product.collections[0]?.collection.handle || product.category
        }`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.title,
        item: `https://syrnstyle.shop/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <ProductDetailClient
        product={product}
        initialColorwayId={initialColorwayId}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
