import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSitePageBySlug, getStaticRouteHandles } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStaticRouteHandles().pages.map((slug) => ({ slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getSitePageBySlug(slug);
  if (!page) return { title: "Page Not Found" };

  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || `${page.title} — SYRN`,
    alternates: { canonical: `/pages/${slug}` },
  };
}

export default async function CmsPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await getSitePageBySlug(slug);
  if (!page) notFound();

  return (
    <div className="bg-[#F8F5F0] text-[#302723] py-14 lg:py-20 min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-6 lg:px-10 space-y-8">
        <div className="border-b border-[#E8DDD2] pb-6">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D] mb-2">
            SYRN Policies & Information
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            {page.title}
          </h1>
        </div>
        <article
          className="bg-white border border-[#E8DDD2] p-6 sm:p-10 text-sm text-[#302723]/85 leading-relaxed space-y-4 [&_h1]:hidden [&_h2]:font-editorial [&_h2]:text-2xl [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:font-medium [&_h3]:mt-4 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1.5 [&_a]:underline [&_a]:text-[#642E3D]"
          dangerouslySetInnerHTML={{ __html: page.contentHtml }}
        />
      </div>
    </div>
  );
}
