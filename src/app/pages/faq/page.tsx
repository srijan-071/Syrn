import { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { stripHtml } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Explore answers on SYRN sizing across 44 bra sizes, fabric care, US shipping, and 30-day returns.",
  alternates: { canonical: "/pages/faq" },
};

export default async function FaqPage() {
  const page = await prisma.sitePage.findUnique({ where: { slug: "faq" } });
  const contentJson = (page?.contentJson || {}) as {
    categories?: Record<string, { question: string; answer: string }[]>;
  };
  const categories = contentJson.categories || {};

  const faqEntries = Object.values(categories).flat();
  const faqLd =
    faqEntries.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqEntries.slice(0, 30).map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: stripHtml(item.answer),
            },
          })),
        }
      : null;

  return (
    <div className="bg-[#F8F5F0] text-[#302723] py-14 lg:py-20 min-h-[75vh]">
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <div className="max-w-4xl mx-auto px-6 lg:px-10 space-y-12">
        <div className="border-b border-[#E8DDD2] pb-8 space-y-3">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
            Client Concierge
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-[#302723]/75">
            Everything you need to know about fit, fabric care, orders, and exchanges.
          </p>
        </div>

        <div className="space-y-10">
          {Object.entries(categories).map(([catName, items]) => (
            <section key={catName} className="space-y-4">
              <h2 className="font-editorial text-3xl text-[#642E3D]">{catName}</h2>
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <details
                    key={idx}
                    className="group bg-white border border-[#E8DDD2] p-5"
                  >
                    <summary className="cursor-pointer font-medium text-sm list-none flex items-center justify-between gap-4">
                      <span>{item.question}</span>
                      <span className="text-[#642E3D] group-open:rotate-45 transition-transform text-lg">
                        +
                      </span>
                    </summary>
                    <div
                      className="mt-3 pt-3 border-t border-[#E8DDD2] text-sm text-[#302723]/80 leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: item.answer }}
                    />
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="bg-[#E8DDD2]/60 p-8 border border-[#E8DDD2] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-editorial text-2xl">Still need assistance?</p>
            <p className="text-xs text-[#302723]/75">
              Message our concierge team for personalized fit or order support.
            </p>
          </div>
          <Link
            href="/pages/contact"
            className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
