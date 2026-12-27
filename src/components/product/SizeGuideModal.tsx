"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: string;
}

const BRA_CHART = [
  { band: "30", underbust: '25–26"', cups: ["30A (30–31\")", "30B (31–32\")", "30C (32–33\")", "30D (33–34\")", "30DD (34–35\")", "30DDD/F (35–36\")", "30G (36–37\")"] },
  { band: "32", underbust: '27–28"', cups: ["32A (32–33\")", "32B (33–34\")", "32C (34–35\")", "32D (35–36\")", "32DD (36–37\")", "32DDD/F (37–38\")", "32G (38–39\")"] },
  { band: "34", underbust: '29–30"', cups: ["34A (34–35\")", "34B (35–36\")", "34C (36–37\")", "34D (37–38\")", "34DD (38–39\")", "34DDD/F (39–40\")", "34G (40–41\")"] },
  { band: "36", underbust: '31–32"', cups: ["36A (37–38\")", "36B (38–39\")", "36C (39–40\")", "36D (40–41\")", "36DD (41–42\")", "36DDD/F (42–43\")", "36G (43–44\")"] },
  { band: "38", underbust: '33–35"', cups: ["—", "38B (39–40\")", "38C (40–41\")", "38D (41–42\")", "38DD (42–43\")", "38DDD/F (43–44\")", "38G (44–45\")"] },
  { band: "40", underbust: '36–38"', cups: ["—", "40B (41–42\")", "40C (42–43\")", "40D (43–44\")", "40DD (44–45\")", "40DDD/F (45–46\")", "40G (46–47\")"] },
  { band: "42", underbust: '39–41"', cups: ["—", "42B (43–44\")", "42C (44–45\")", "42D (45–46\")", "42DD (46–47\")", "42DDD/F (47–48\")", "—"] },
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

const PANTY_APPAREL_CHART = [
  { size: "XXS", us: "00", waist: '23–24"', hips: '32–34"' },
  { size: "XS", us: "0–2", waist: '24.5–26.5"', hips: '34.5–35.5"' },
  { size: "S", us: "4–6", waist: '27–29"', hips: '36–38"' },
  { size: "M", us: "8–10", waist: '29.5–31.5"', hips: '38.5–40.5"' },
  { size: "L", us: "12–14", waist: '32–34"', hips: '41–43.5"' },
  { size: "XL", us: "16", waist: '34.5–38"', hips: '44–47"' },
  { size: "2X", us: "18–20", waist: '38.5–41.5"', hips: '47.5–50.5"' },
  { size: "3X", us: "22", waist: '42–45.5"', hips: '51–54"' },
];

export function SizeGuideModal({ open, onClose, initialTab = "bras" }: SizeGuideModalProps) {
  const [tab, setTab] = useState(
    ["bras", "bralettes", "panties"].includes(initialTab) ? initialTab : "bras"
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] bg-[#302723]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-[#F8F5F0] text-[#302723] border border-[#E8DDD2] p-6 sm:p-10 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E8DDD2]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
              SYRN Fit Architecture
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-light mt-1">
              Size & Fit Guide
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close size guide" className="p-1.5">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 my-6">
          {[
            { id: "bras", label: "Bras (44 Sizes)" },
            { id: "bralettes", label: "Bralettes & DD+/DDD+" },
            { id: "panties", label: "Panties & Apparel" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.18em] border ${
                tab === t.id
                  ? "bg-[#302723] text-[#F8F5F0] border-[#302723]"
                  : "bg-white border-[#E8DDD2] hover:border-[#302723]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "bras" && (
          <div className="space-y-4">
            <p className="text-sm text-[#302723]/80">
              Measure snugly around your ribcage directly under your bust (Underbust), then measure around the fullest part of your bust.
            </p>
            <div className="overflow-x-auto border border-[#E8DDD2] bg-white">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                  <tr>
                    <th className="p-2">Band</th>
                    <th className="p-2">Underbust</th>
                    <th className="p-2">A</th>
                    <th className="p-2">B</th>
                    <th className="p-2">C</th>
                    <th className="p-2">D</th>
                    <th className="p-2">DD/E</th>
                    <th className="p-2">DDD/F</th>
                    <th className="p-2">G</th>
                  </tr>
                </thead>
                <tbody>
                  {BRA_CHART.map((row) => (
                    <tr key={row.band} className="border-t border-[#E8DDD2]">
                      <td className="p-2 font-semibold">{row.band}</td>
                      <td className="p-2 text-[#302723]/75">{row.underbust}</td>
                      {row.cups.map((c, idx) => (
                        <td key={idx} className="p-2 whitespace-nowrap">
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "bralettes" && (
          <div className="space-y-4">
            <p className="text-sm text-[#302723]/80">
              SYRN bralettes and bodysuits offer dedicated DD+ and DDD+ cup-scaled silhouettes for fuller busts with smaller bands.
            </p>
            <div className="overflow-x-auto border border-[#E8DDD2] bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Band</th>
                    <th className="p-3">A</th>
                    <th className="p-3">B</th>
                    <th className="p-3">C</th>
                    <th className="p-3">D</th>
                    <th className="p-3">DD/E</th>
                    <th className="p-3">DDD/F</th>
                    <th className="p-3">G</th>
                  </tr>
                </thead>
                <tbody>
                  {BRALETTE_CHART.map((row) => (
                    <tr key={row.band} className="border-t border-[#E8DDD2]">
                      <td className="p-3 font-semibold">{row.band}</td>
                      {row.values.map((v, idx) => (
                        <td key={idx} className="p-3 whitespace-nowrap">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "panties" && (
          <div className="space-y-4">
            <p className="text-sm text-[#302723]/80">
              Panties, corsets, bodysuits, and loungewear follow US sizing across XXS–3X.
            </p>
            <div className="overflow-x-auto border border-[#E8DDD2] bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#E8DDD2]/70 uppercase tracking-wider">
                  <tr>
                    <th className="p-3">SYRN Size</th>
                    <th className="p-3">US Numeric</th>
                    <th className="p-3">Natural Waist</th>
                    <th className="p-3">Fullest Hips</th>
                  </tr>
                </thead>
                <tbody>
                  {PANTY_APPAREL_CHART.map((row) => (
                    <tr key={row.size} className="border-t border-[#E8DDD2]">
                      <td className="p-3 font-semibold">{row.size}</td>
                      <td className="p-3">{row.us}</td>
                      <td className="p-3">{row.waist}</td>
                      <td className="p-3">{row.hips}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
