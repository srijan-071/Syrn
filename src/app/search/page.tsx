import { Metadata } from "next";
import Link from "next/link";
import { searchCatalog } from "@/lib/catalog";
import { ProductCard } from "@/components/catalog/ProductCard";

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
  const sp = await searchParams;
  const query = (sp.q || "").trim();
  const data = await searchCatalog(query, 36);

  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[75vh] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 space-y-10">
        <div className="border-b border-[#E8DDD2] pb-6 space-y-4">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
            Archive Search
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            {query ? `Results for “${query}”` : "Search SYRN"}
          </h1>
          <form action="/search" method="GET" className="flex max-w-xl gap-3">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search styles, shades, fabrics, or SKUs..."
              className="flex-1 px-4 py-3 text-sm border border-[#302723]/25 bg-white focus:outline-none focus:border-[#302723]"
            />
            <button
              type="submit"
              className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
            >
              Search
            </button>
          </form>
        </div>

        {query && data.products.length === 0 ? (
          <div className="bg-white border border-[#E8DDD2] p-12 text-center space-y-4">
            <p className="font-editorial text-3xl">No pieces found</p>
            <p className="text-sm text-[#302723]/70">
              Try a popular search or browse our full collection.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {data.popularSearches.map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="px-4 py-2 bg-[#E8DDD2]/60 text-xs hover:bg-[#302723] hover:text-white"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {data.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
