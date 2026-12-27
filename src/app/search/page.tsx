import { Suspense } from "react";
import { Metadata } from "next";
import { searchCatalog } from "@/lib/catalog";
import { SearchResultsClient } from "@/components/catalog/SearchResultsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Catalog | SYRN",
  description: "Search SYRN lingerie, bras, panties, corsets, bodysuits, and SKUs.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp =
    process.env.GITHUB_PAGES === "true" ? {} : await searchParams;
  const query = (sp.q || "").trim();
  const data = await searchCatalog(query, 36);

  return (
    <Suspense fallback={<div className="p-12 text-center">Loading search...</div>}>
      <SearchResultsClient
        initialQuery={query}
        initialProducts={data.products}
        initialPopularSearches={data.popularSearches}
      />
    </Suspense>
  );
}
