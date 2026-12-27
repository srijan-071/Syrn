import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCollectionListing,
  getStaticRouteHandles,
  SortOption,
} from "@/lib/catalog";
import { CollectionExplorer } from "@/components/catalog/CollectionExplorer";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStaticRouteHandles().collections.map((handle) => ({ handle }));
}

interface PageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  const data = await getCollectionListing(handle, { pageSize: 1 });
  if (!data) return { title: "Collection Not Found" };

  return {
    title: data.collection.seoTitle,
    description: data.collection.seoDescription,
    alternates: { canonical: `/collections/${handle}` },
    openGraph: {
      title: data.collection.seoTitle,
      description: data.collection.seoDescription,
      url: `https://syrnstyle.shop/collections/${handle}`,
      ...(data.collection.bannerUrl ? { images: [data.collection.bannerUrl] } : {}),
    },
  };
}

function asArray(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

export default async function CollectionPage({ params, searchParams }: PageProps) {
  const { handle } = await params;
  const sp = process.env.GITHUB_PAGES === "true" ? {} : await searchParams;

  const sort = (typeof sp.sort === "string" ? sp.sort : "bestselling") as SortOption;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1));
  const minPrice = typeof sp.minPrice === "string" && sp.minPrice ? Number(sp.minPrice) * 100 : undefined;
  const maxPrice = typeof sp.maxPrice === "string" && sp.maxPrice ? Number(sp.maxPrice) * 100 : undefined;

  const data = await getCollectionListing(handle, {
    sizes: asArray(sp.size),
    colors: asArray(sp.color),
    materials: asArray(sp.material),
    categories: asArray(sp.cat),
    minPriceCents: minPrice,
    maxPriceCents: maxPrice,
    inStockOnly: sp.inStock === "true",
    sort,
    page,
    pageSize: 24,
  });

  if (!data) {
    notFound();
  }

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://syrnstyle.shop/" },
      {
        "@type": "ListItem",
        position: 2,
        name: data.collection.title,
        item: `https://syrnstyle.shop/collections/${handle}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <Suspense fallback={<div className="p-12 text-center text-sm">Loading collection...</div>}>
        <CollectionExplorer
          collection={data.collection}
          products={data.products}
          totalCount={data.totalCount}
          page={data.page}
          totalPages={data.totalPages}
          facets={data.facets}
        />
      </Suspense>
    </>
  );
}
