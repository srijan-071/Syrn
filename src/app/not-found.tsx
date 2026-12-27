import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-[#F8F5F0] text-[#302723] min-h-[70vh] flex items-center justify-center px-6">
      <div className="max-w-md text-center space-y-5">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#642E3D]">404 · Not Found</p>
        <h1 className="font-editorial text-5xl font-light">This piece has moved</h1>
        <p className="text-sm text-[#302723]/75">
          The page or silhouette you requested is unavailable. Explore our active collections below.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-7 py-3 bg-[#302723] text-[#F8F5F0] text-xs uppercase tracking-[0.2em]"
          >
            Return Home
          </Link>
          <Link
            href="/collections/all"
            className="px-7 py-3 border border-[#302723] text-xs uppercase tracking-[0.2em]"
          >
            Shop All
          </Link>
        </div>
      </div>
    </div>
  );
}
