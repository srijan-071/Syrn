import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { getSiteSettings } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://syrnstyle.shop"),
  title: {
    default: "SYRN — Elevated Lingerie, Engineered Bras & Loungewear | syrnstyle.shop",
    template: "%s | SYRN",
  },
  description:
    "Discover SYRN luxury intimates—crafted in up to 44 bra sizes across Comfy, Romantic, Seductress, and Playful collections.",
  openGraph: {
    type: "website",
    siteName: "SYRN",
    url: "https://syrnstyle.shop",
    title: "SYRN — Elevated Lingerie, Engineered Bras & Loungewear",
    description:
      "Architectural lift, delicate French-inspired lace, and modern loungewear designed in 44 sizes.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SYRN — Luxury Lingerie & Intimates",
    description: "Discover 44-size bras, lace bodysuits, corsets, and matching sets at syrnstyle.shop.",
  },
  alternates: {
    canonical: "/",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, navCollections] = await Promise.all([
    getSiteSettings(),
    prisma.collection.findMany({
      where: {
        handle: {
          in: [
            "seductress",
            "romantic",
            "comfy",
            "playful",
            "bras",
            "bralettes",
            "panties",
            "corsets-bodysuits",
            "sets",
            "bridal-edit",
          ],
        },
      },
      select: { handle: true, title: true, imageUrl: true },
    }),
  ]);
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://syrnstyle.shop/#organization",
        name: "SYRN",
        url: "https://syrnstyle.shop",
        email: settings.contactEmail,
        description: settings.defaultSeoDescription,
      },
      {
        "@type": "WebSite",
        "@id": "https://syrnstyle.shop/#website",
        url: "https://syrnstyle.shop",
        name: "SYRN",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://syrnstyle.shop/search?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} antialiased`}>
      <body className="min-h-screen flex flex-col bg-[#F8F5F0] text-[#302723]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <StoreProvider>
          <SiteHeader
            announcementMessages={settings.announcementMessages}
            navCollections={navCollections}
          />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <CartDrawer />
          <SearchOverlay />
        </StoreProvider>
      </body>
    </html>
  );
}
