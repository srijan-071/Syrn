export interface VideoSource {
  url: string;
  format: string;
  mimeType: string;
  width?: number;
  height?: number;
}

export function getOptimizedImageUrl(
  url?: string | null,
  cloudinaryUrl?: string | null,
  cloudinaryPublicId?: string | null,
  width = 1200
): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (cloudName && cloudinaryPublicId) {
    return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,w_${width},c_limit/${cloudinaryPublicId}`;
  }
  if (cloudinaryUrl) return cloudinaryUrl;
  if (!url) return "";

  const normalized = url.startsWith("//") ? `https:${url}` : url;
  if (normalized.includes("cdn.shopify.com") || normalized.includes("syrn.com/cdn/shop")) {
    if (/[?&]width=\d+/.test(normalized)) {
      return normalized.replace(/([?&])width=\d+/, `$1width=${width}`);
    }
    const sep = normalized.includes("?") ? "&" : "?";
    return `${normalized}${sep}width=${width}`;
  }
  return normalized;
}

export function pickBestVideoUrl(sources: unknown): { mp4Url: string | null; hlsUrl: string | null } {
  if (!Array.isArray(sources)) return { mp4Url: null, hlsUrl: null };
  const typed = sources as VideoSource[];
  const mp4s = typed
    .filter((s) => s.format === "mp4" || s.mimeType === "video/mp4")
    .sort((a, b) => (b.height ?? 0) - (a.height ?? 0));
  const preferredMp4 = mp4s.find((s) => (s.height ?? 0) <= 1080) ?? mp4s[0];
  const hls = typed.find((s) => s.format === "m3u8" || s.mimeType?.includes("mpegURL"));
  return {
    mp4Url: preferredMp4?.url ?? null,
    hlsUrl: hls?.url ?? null,
  };
}
