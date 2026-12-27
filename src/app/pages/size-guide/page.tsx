import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Size & Fit Guide — 44 Bra Sizes & Apparel Charts",
  description:
    "Measure your band and bust accurately using SYRN's 44-size bra matrix, DD+/DDD+ bralette proportions, and panty & loungewear charts.",
  alternates: { canonical: "/pages/size-guide" },
};

const BRA_CHART = [
  { band: "30", underbust: '25–26"', cups: ["30A", "30B", "30C", "30D", "30DD", "30DDD/F", "30G"] },
  { band: "32", underbust: '27–28"', cups: ["32A", "32B", "32C", "32D", "32DD", "32DDD/F", "32G"] },
  { band: "34", underbust: '29–30"', cups: ["34A", "34B", "34C", "34D", "34DD", "34DDD/F", "34G"] },
  { band: "36", underbust: '31–32"', cups: ["36A", "36B", "36C", "36D", "36DD", "36DDD/F", "36G"] },
  { band: "38", underbust: '33–35"', cups: ["—", "38B", "38C", "38D", "38DD", "38DDD/F", "38G"] },
  { band: "40", underbust: '36–38"', cups: ["—", "40B", "40C", "40D", "40DD", "40DDD/F", "40G"] },
  { band: "42", underbust: '39–41"', cups: ["—", "42B", "42C", "42D", "42DD", "42DDD/F", "—"] },
];

const BRALETTE_CHART = [
  { band: "30", values: ["XXS", "XXS", "XS", "XS", "XS DD+", "XXS DDD+", "—"] },
  { band: "32", values: ["XS", "XS", "S", "S", "XS DD+", "S DD+", "XS DDD+"] },
  { band: "34", values: ["S", "S", "M", "M", "S DD+", "M DD+", "S DDD+"] },
  { band: "36", values: ["M", "M", "L", "L", "M DD+", "L DD+", "—"] },
  { band: "38", values: ["—", "L", "L", "XL", "L DD+", "XL DD+", "—"] },
  { band: "40", values: ["—", "XL", "XL", "2X", "XL DD+", "—", "—"] },
  { band: "42", values: ["—", "2X", "2X", "2X", "—", "—", "—"] },
];

const APPAREL_CHART = [
  { size: "XXS", us: "00", waist: '23–24"', hips: '32–34"' },
  { size: "XS", us: "0–2", waist: '24.5–26.5"', hips: '34.5–35.5"' },
  { size: "S", us: "4–6", waist: '27–29"', hips: '36–38"' },
  { size: "M", us: "8–10", waist: '29.5–31.5"', hips: '38.5–40.5"' },
  { size: "L", us: "12–14", waist: '32–34"', hips: '41–43.5"' },
  { size: "XL", us: "16", waist: '34.5–38"', hips: '44–47"' },
  { size: "2X", us: "18–20", waist: '38.5–41.5"', hips: '47.5–50.5"' },
  { size: "3X", us: "22", waist: '42–45.5"', hips: '51–54"' },
];

export default function SizeGuidePage() {
  return (
    <div className="bg-[#F8F5F0] text-[#302723] py-14 lg:py-20">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 space-y-12">
        <div className="border-b border-[#E8DDD2] pb-8 space-y-3">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
            Precision Sizing · 44 Bra Sizes
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">
            Size & Fit Guide
          </h1>
          <p className="text-sm text-[#302723]/80 max-w-2xl leading-relaxed">
            Measure snugly around your ribcage directly under your bust for your band, and across the fullest part of your bust while wearing a non-padded bra for your cup size.
          </p>
        </div>

        {/* Bra Size Chart */}
        <section className="space-y-4">
          <h2 className="font-editorial text-3xl">Bras (30A – 42DDD/F)</h2>
          <div className="overflow-x-auto bg-white border border-[#E8DDD2]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Band</th>
                  <th className="p-3.5">Underbust</th>
                  <th className="p-3.5">A</th>
                  <th className="p-3.5">B</th>
                  <th className="p-3.5">C</th>
                  <th className="p-3.5">D</th>
                  <th className="p-3.5">DD/E</th>
                  <th className="p-3.5">DDD/F</th>
                  <th className="p-3.5">G</th>
                </tr>
              </thead>
              <tbody>
                {BRA_CHART.map((row) => (
                  <tr key={row.band} className="border-t border-[#E8DDD2]">
                    <td className="p-3.5 font-semibold">{row.band}</td>
                    <td className="p-3.5 text-[#302723]/70">{row.underbust}</td>
                    {row.cups.map((c, idx) => (
                      <td key={idx} className="p-3.5">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bralettes / DD+ Matrix */}
        <section className="space-y-4">
          <h2 className="font-editorial text-3xl">Bralettes & DD+ / DDD+ Proportions</h2>
          <div className="overflow-x-auto bg-white border border-[#E8DDD2]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Band</th>
                  <th className="p-3.5">A</th>
                  <th className="p-3.5">B</th>
                  <th className="p-3.5">C</th>
                  <th className="p-3.5">D</th>
                  <th className="p-3.5">DD/E</th>
                  <th className="p-3.5">DDD/F</th>
                  <th className="p-3.5">G</th>
                </tr>
              </thead>
              <tbody>
                {BRALETTE_CHART.map((row) => (
                  <tr key={row.band} className="border-t border-[#E8DDD2]">
                    <td className="p-3.5 font-semibold">{row.band}</td>
                    {row.values.map((v, idx) => (
                      <td key={idx} className="p-3.5">{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Panties & Apparel */}
        <section className="space-y-4">
          <h2 className="font-editorial text-3xl">Panties, Corsets, Bodysuits & Apparel</h2>
          <div className="overflow-x-auto bg-white border border-[#E8DDD2]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">SYRN Size</th>
                  <th className="p-3.5">US Numeric</th>
                  <th className="p-3.5">Waist</th>
                  <th className="p-3.5">Hips</th>
                </tr>
              </thead>
              <tbody>
                {APPAREL_CHART.map((row) => (
                  <tr key={row.size} className="border-t border-[#E8DDD2]">
                    <td className="p-3.5 font-semibold">{row.size}</td>
                    <td className="p-3.5">{row.us}</td>
                    <td className="p-3.5">{row.waist}</td>
                    <td className="p-3.5">{row.hips}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="p-6 bg-[#E8DDD2]/60 border border-[#E8DDD2] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-editorial text-2xl">Between two sizes?</p>
            <p className="text-xs text-[#302723]/75">
              Our client concierge helps match your exact measurements. Size exchanges are complimentary.
            </p>
          </div>
          <Link
            href="/pages/contact"
            className="px-6 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em] shrink-0"
          >
            Ask a Fit Specialist
          </Link>
        </div>
      </div>
    </div>
  );
}
