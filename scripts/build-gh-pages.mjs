import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const STAGE = path.join(ROOT, ".gh-pages-tmp");
const OUT_DEST = path.join(ROOT, "out");
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "/Syrn";
const SITE_URL = `https://srijan-071.github.io${BASE_PATH}`;

const COPY_ITEMS = [
  "src",
  "prisma",
  "data",
  "public",
  "next.config.ts",
  "tsconfig.json",
  "package.json",
  "eslint.config.mjs",
];

const SERVER_ONLY_STAGE_PATHS = [
  "src/app/api",
  "src/app/sitemap.ts",
  "src/app/robots.ts",
];

const DYNAMIC_PAGE_FILES = [
  "src/app/page.tsx",
  "src/app/collections/[handle]/page.tsx",
  "src/app/products/[slug]/page.tsx",
  "src/app/pages/[slug]/page.tsx",
  "src/app/pages/about-us/page.tsx",
  "src/app/pages/faq/page.tsx",
  "src/app/search/page.tsx",
];

function run(cmd, cwd, extraEnv = {}) {
  execSync(cmd, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
}

function cleanStageDir() {
  const nmDest = path.join(STAGE, "node_modules");
  try {
    if (fs.lstatSync(nmDest)) {
      fs.unlinkSync(nmDest);
    }
  } catch {
    // not present
  }
  fs.rmSync(STAGE, { recursive: true, force: true });
}

try {
  cleanStageDir();
  fs.mkdirSync(STAGE, { recursive: true });
  fs.rmSync(OUT_DEST, { recursive: true, force: true });

  // 1. Copy source & config into isolated build stage (zero mutations to live repo)
  for (const rel of COPY_ITEMS) {
    const srcPath = path.join(ROOT, rel);
    if (fs.existsSync(srcPath)) {
      fs.cpSync(srcPath, path.join(STAGE, rel), { recursive: true });
    }
  }

  // Link node_modules into stage cleanly on both Windows and Linux
  const nmSrc = path.join(ROOT, "node_modules");
  const nmDest = path.join(STAGE, "node_modules");
  fs.symlinkSync(nmSrc, nmDest, process.platform === "win32" ? "junction" : "dir");

  // 2. Generate static client catalog bundle directly inside stage public/
  const stageStaticJson = path.join(STAGE, "public", "static-store-data.json");
  run(`npx tsx scripts/export-static-bundle.ts "${stageStaticJson}"`, ROOT);

  // 3. Remove server-only routes in stage
  for (const rel of SERVER_ONLY_STAGE_PATHS) {
    fs.rmSync(path.join(STAGE, rel), { recursive: true, force: true });
  }

  // 4. Switch dynamic SSR pages in stage to force-static
  for (const rel of DYNAMIC_PAGE_FILES) {
    const abs = path.join(STAGE, rel);
    if (fs.existsSync(abs)) {
      const content = fs.readFileSync(abs, "utf-8").replace(
        'export const dynamic = "force-dynamic";',
        'export const dynamic = "force-static";'
      );
      fs.writeFileSync(abs, content, "utf-8");
    }
  }

  // 5. Run Next.js static export build inside stage
  run("npx next build", STAGE, {
    GITHUB_PAGES: "true",
    NEXT_PUBLIC_STATIC_EXPORT: "true",
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
    NEXT_PUBLIC_SITE_URL: SITE_URL,
  });

  // 6. Export ./out + .nojekyll + static robots.txt & sitemap.xml
  const stageOut = path.join(STAGE, "out");
  fs.cpSync(stageOut, OUT_DEST, { recursive: true });
  fs.writeFileSync(path.join(OUT_DEST, ".nojekyll"), "", "utf-8");
  fs.writeFileSync(
    path.join(OUT_DEST, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    "utf-8"
  );

  const bundle = JSON.parse(
    fs.readFileSync(path.join(OUT_DEST, "static-store-data.json"), "utf-8")
  );
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/collections/all/`,
    ...bundle.collections.map((c) => `${SITE_URL}/collections/${c.handle}/`),
    ...bundle.products.map((p) => `${SITE_URL}/products/${p.slug}/`),
  ];
  const sitemapXml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n") +
    `\n</urlset>\n`;
  fs.writeFileSync(path.join(OUT_DEST, "sitemap.xml"), sitemapXml, "utf-8");

  console.log(`Static GitHub Pages build ready in ./out (${urls.length} sitemap URLs)`);
} finally {
  cleanStageDir();
}
