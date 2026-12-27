import fs from "fs";
import path from "path";
import { staticBuildClientStorePayload } from "../src/lib/static-catalog";

const payload = staticBuildClientStorePayload();
const outPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(process.cwd(), "public", "static-store-data.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload), "utf-8");
console.log(
  `Generated static-store-data.json (${payload.products.length} products, ${payload.collections.length} collections, ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`
);
