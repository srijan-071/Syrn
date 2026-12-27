"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Plus, Search, Trash2, Upload } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { getOptimizedImageUrl } from "@/lib/media";

interface VariantRow {
  id: string;
  sku: string;
  colorName: string;
  sizeName: string;
  priceCents: number;
  inventoryQty: number;
  available: boolean;
}

interface ProductAdminRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  productType: string;
  eyebrowAesthetic: string | null;
  fabricComposition: string | null;
  careInstructions: string | null;
  basePriceCents: number;
  totalStock: number;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  isBestseller: boolean;
  isNewArrival: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  variants: VariantRow[];
  media: { id: string; mediaType: "IMAGE" | "VIDEO"; url: string; cloudinaryUrl: string | null }[];
}

export function AdminProductsTab({ showToast }: { showToast: (m: string) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [products, setProducts] = useState<ProductAdminRow[]>([]);
  const [selected, setSelected] = useState<ProductAdminRow | null>(null);
  const [creating, setCreating] = useState(false);

  // Create form state
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState("bras");
  const [newPrice, setNewPrice] = useState("68");
  const [newColor, setNewColor] = useState("Espresso");
  const [newSize, setNewSize] = useState("34C");
  const [newSku, setNewSku] = useState("");
  const [newQty, setNewQty] = useState("15");
  const [newImg, setNewImg] = useState("");
  const [newVid, setNewVid] = useState("");

  // Variant add state
  const [vColor, setVColor] = useState("Black");
  const [vSize, setVSize] = useState("M");
  const [vSku, setVSku] = useState("");
  const [vPrice, setVPrice] = useState("68");
  const [vQty, setVQty] = useState("10");

  const loadProducts = useCallback(async () => {
    const res = await fetch(
      `/api/admin/products?q=${encodeURIComponent(query)}&page=${page}`
    );
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
    }
  }, [query, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadProducts(), 200);
    return () => clearTimeout(t);
  }, [loadProducts]);

  const handleFileUpload = async (
    file: File,
    onUrl: (url: string) => void
  ) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      onUrl(data.url);
      showToast("Media uploaded");
    } else {
      showToast(data.error || "Upload failed");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        description: newDesc,
        category: newCat,
        productType: newCat === "bras" ? "Bras" : newCat === "bodysuits" ? "Bodysuit" : "Intimate Apparel",
        basePriceCents: Math.round(Number(newPrice) * 100),
        colorName: newColor,
        sizeName: newSize,
        sku: newSku || `SYRN-${Date.now().toString().slice(-6)}`,
        inventoryQty: Number(newQty),
        imageUrl: newImg || undefined,
        videoUrl: newVid || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Product created");
      setCreating(false);
      setNewTitle("");
      setNewDesc("");
      setNewSku("");
      await loadProducts();
    } else {
      showToast(data.error || "Create failed");
    }
  };

  const handleSaveSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/admin/products/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: selected.title,
        description: selected.description,
        category: selected.category,
        fabricComposition: selected.fabricComposition,
        careInstructions: selected.careInstructions,
        basePriceCents: selected.basePriceCents,
        status: selected.status,
        isBestseller: selected.isBestseller,
        isNewArrival: selected.isNewArrival,
        seoTitle: selected.seoTitle,
        seoDescription: selected.seoDescription,
      }),
    });
    if (res.ok) {
      showToast("Product updated");
      await loadProducts();
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Delete this product and all its variants?")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (selected?.id === id) setSelected(null);
      showToast("Product deleted");
      await loadProducts();
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch("/api/admin/variants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: selected.id,
        colorName: vColor,
        sizeName: vSize,
        sku: vSku || `SYRN-${Date.now().toString().slice(-6)}`,
        priceCents: Math.round(Number(vPrice) * 100),
        inventoryQty: Number(vQty),
      }),
    });
    if (res.ok) {
      showToast("Variant added");
      setVSku("");
      const refreshed = await fetch(`/api/admin/products/${selected.id}`).then((r) => r.json());
      if (refreshed.product) setSelected(refreshed.product);
      await loadProducts();
    }
  };

  const handleUpdateVariantQty = async (v: VariantRow, qty: number) => {
    const res = await fetch("/api/admin/variants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: v.id, inventoryQty: Math.max(0, qty) }),
    });
    if (res.ok && selected) {
      const refreshed = await fetch(`/api/admin/products/${selected.id}`).then((r) => r.json());
      if (refreshed.product) setSelected(refreshed.product);
      showToast("Inventory updated");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#302723]/45" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by title, style #, or SKU..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-[#E8DDD2] bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setCreating((c) => !c);
            setSelected(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.18em]"
        >
          <Plus className="w-3.5 h-3.5" /> Add Product
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreateProduct}
          className="bg-white border border-[#E8DDD2] p-6 space-y-4"
        >
          <h3 className="font-editorial text-2xl">New Product</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Product title"
              className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            >
              <option value="bras">Bras</option>
              <option value="bralettes">Bralettes</option>
              <option value="panties">Panties</option>
              <option value="lingerie">Lingerie</option>
              <option value="corsets">Corsets</option>
              <option value="bodysuits">Bodysuits</option>
              <option value="lounge-sleep">Lounge & Sleep</option>
              <option value="sets">Sets</option>
              <option value="accessories">Accessories</option>
            </select>
            <input
              type="number"
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price ($)"
              className="px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
            />
          </div>
          <textarea
            required
            rows={3}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Editorial description..."
            className="w-full px-3.5 py-2.5 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input value={newColor} onChange={(e) => setNewColor(e.target.value)} placeholder="Initial Color" className="px-3 py-2 text-sm border border-[#E8DDD2]" />
            <input value={newSize} onChange={(e) => setNewSize(e.target.value)} placeholder="Initial Size" className="px-3 py-2 text-sm border border-[#E8DDD2]" />
            <input value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="SKU" className="px-3 py-2 text-sm border border-[#E8DDD2]" />
            <input type="number" value={newQty} onChange={(e) => setNewQty(e.target.value)} placeholder="Stock" className="px-3 py-2 text-sm border border-[#E8DDD2]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex gap-2">
              <input value={newImg} onChange={(e) => setNewImg(e.target.value)} placeholder="Image URL or upload ->" className="flex-1 px-3 py-2 text-sm border border-[#E8DDD2]" />
              <label className="px-3 py-2 border border-[#302723] text-xs cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && void handleFileUpload(e.target.files[0], setNewImg)} />
              </label>
            </div>
            <div className="flex gap-2">
              <input value={newVid} onChange={(e) => setNewVid(e.target.value)} placeholder="Video URL or upload ->" className="flex-1 px-3 py-2 text-sm border border-[#E8DDD2]" />
              <label className="px-3 py-2 border border-[#302723] text-xs cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Video
                <input type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files?.[0] && void handleFileUpload(e.target.files[0], setNewVid)} />
              </label>
            </div>
          </div>
          <button type="submit" className="px-6 py-3 bg-[#642E3D] text-white text-xs uppercase tracking-[0.2em]">
            Save New Product
          </button>
        </form>
      )}

      {selected && (
        <div className="bg-white border border-[#E8DDD2] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E8DDD2] pb-3">
            <h3 className="font-editorial text-2xl">Editing: {selected.title}</h3>
            <button type="button" onClick={() => setSelected(null)} className="text-xs underline">
              Close Editor
            </button>
          </div>
          <form onSubmit={handleSaveSelected} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                value={selected.title}
                onChange={(e) => setSelected({ ...selected, title: e.target.value })}
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
              />
              <input
                type="number"
                value={Math.round(selected.basePriceCents / 100)}
                onChange={(e) =>
                  setSelected({ ...selected, basePriceCents: Number(e.target.value) * 100 })
                }
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
              />
              <select
                value={selected.status}
                onChange={(e) =>
                  setSelected({ ...selected, status: e.target.value as ProductAdminRow["status"] })
                }
                className="px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={selected.description}
              onChange={(e) => setSelected({ ...selected, description: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E8DDD2]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                value={selected.fabricComposition || ""}
                onChange={(e) => setSelected({ ...selected, fabricComposition: e.target.value })}
                placeholder="Fabric composition"
                className="px-3.5 py-2 text-sm border border-[#E8DDD2]"
              />
              <input
                value={selected.seoTitle || ""}
                onChange={(e) => setSelected({ ...selected, seoTitle: e.target.value })}
                placeholder="SEO Title"
                className="px-3.5 py-2 text-sm border border-[#E8DDD2]"
              />
            </div>
            <div className="flex flex-wrap gap-5 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.isBestseller}
                  onChange={(e) => setSelected({ ...selected, isBestseller: e.target.checked })}
                />
                Bestseller
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.isNewArrival}
                  onChange={(e) => setSelected({ ...selected, isNewArrival: e.target.checked })}
                />
                New Arrival
              </label>
            </div>
            <button type="submit" className="px-6 py-2.5 bg-[#302723] text-white text-xs uppercase tracking-[0.2em]">
              Save Product Details
            </button>
          </form>

          {/* Media Attach */}
          <div className="pt-4 border-t border-[#E8DDD2] flex flex-wrap items-center gap-3">
            <span className="text-xs uppercase tracking-wider text-[#642E3D]">Upload Media:</span>
            <label className="px-3 py-2 border border-[#E8DDD2] text-xs cursor-pointer inline-flex items-center gap-1.5 hover:border-[#302723]">
              <Upload className="w-3.5 h-3.5" /> Add Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleFileUpload(file, async (url) => {
                      await fetch(`/api/admin/products/${selected.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ newImageUrl: url }),
                      });
                      const refreshed = await fetch(`/api/admin/products/${selected.id}`).then((r) => r.json());
                      if (refreshed.product) setSelected(refreshed.product);
                    });
                  }
                }}
              />
            </label>
            <label className="px-3 py-2 border border-[#E8DDD2] text-xs cursor-pointer inline-flex items-center gap-1.5 hover:border-[#302723]">
              <Upload className="w-3.5 h-3.5" /> Add Video
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleFileUpload(file, async (url) => {
                      await fetch(`/api/admin/products/${selected.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ newVideoUrl: url }),
                      });
                      const refreshed = await fetch(`/api/admin/products/${selected.id}`).then((r) => r.json());
                      if (refreshed.product) setSelected(refreshed.product);
                    });
                  }
                }}
              />
            </label>
          </div>

          {/* Variants Manager */}
          <div className="pt-4 border-t border-[#E8DDD2] space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] text-[#642E3D]">
              Variants & Stock ({selected.variants.length})
            </h4>
            <form onSubmit={handleAddVariant} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              <input value={vColor} onChange={(e) => setVColor(e.target.value)} placeholder="Color" className="px-2.5 py-2 text-xs border border-[#E8DDD2]" />
              <input value={vSize} onChange={(e) => setVSize(e.target.value)} placeholder="Size" className="px-2.5 py-2 text-xs border border-[#E8DDD2]" />
              <input value={vSku} onChange={(e) => setVSku(e.target.value)} placeholder="SKU" className="px-2.5 py-2 text-xs border border-[#E8DDD2]" />
              <input type="number" value={vPrice} onChange={(e) => setVPrice(e.target.value)} placeholder="Price $" className="px-2.5 py-2 text-xs border border-[#E8DDD2]" />
              <input type="number" value={vQty} onChange={(e) => setVQty(e.target.value)} placeholder="Qty" className="px-2.5 py-2 text-xs border border-[#E8DDD2]" />
              <button type="submit" className="bg-[#302723] text-white text-xs uppercase tracking-wider">Add Variant</button>
            </form>
            <div className="max-h-56 overflow-y-auto border border-[#E8DDD2]">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8F5F0]">
                  <tr>
                    <th className="p-2.5">SKU</th>
                    <th className="p-2.5">Color / Size</th>
                    <th className="p-2.5">Price</th>
                    <th className="p-2.5">Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.variants.slice(0, 60).map((v) => (
                    <tr key={v.id} className="border-t border-[#E8DDD2]">
                      <td className="p-2.5 font-mono text-[11px]">{v.sku}</td>
                      <td className="p-2.5">{v.colorName} / {v.sizeName}</td>
                      <td className="p-2.5">{formatPrice(v.priceCents, true)}</td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          defaultValue={v.inventoryQty}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== v.inventoryQty) void handleUpdateVariantQty(v, val);
                          }}
                          className="w-16 px-2 py-1 border border-[#E8DDD2]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Product Table */}
      <div className="bg-white border border-[#E8DDD2] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#E8DDD2]/55 uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Variants</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const img = p.media.find((m) => m.mediaType === "IMAGE");
              return (
                <tr key={p.id} className="border-t border-[#E8DDD2] hover:bg-[#F8F5F0]/60">
                  <td className="p-3.5 flex items-center gap-3">
                    <div className="relative w-10 h-12 bg-[#E8DDD2] shrink-0 overflow-hidden">
                      {img && (
                        <Image
                          src={getOptimizedImageUrl(img.url, img.cloudinaryUrl, null, 120)}
                          alt={p.title}
                          fill
                          sizes="40px"
                          className="object-cover object-top"
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{p.title}</p>
                      <p className="text-[11px] text-[#302723]/55">{p.slug}</p>
                    </div>
                  </td>
                  <td className="p-3.5 capitalize">{p.category}</td>
                  <td className="p-3.5">{formatPrice(p.basePriceCents)}</td>
                  <td className="p-3.5">{p.variants.length}</td>
                  <td className="p-3.5">{p.totalStock}</td>
                  <td className="p-3.5 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(p);
                        setCreating(false);
                      }}
                      className="underline text-[#642E3D]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      aria-label="Delete product"
                      className="text-[#302723]/50 hover:text-[#642E3D]"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {total > 25 && (
        <div className="flex justify-between items-center text-xs">
          <span>
            Page {page} · {total} products total
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-4 py-2 border border-[#E8DDD2] bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page * 25 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-4 py-2 border border-[#E8DDD2] bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
