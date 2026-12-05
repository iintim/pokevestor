import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = path.join(process.cwd(), "data");

function gzipFile(rel: string) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return;
  const out = `${full}.gz`;
  const buf = fs.readFileSync(full);
  fs.writeFileSync(out, zlib.gzipSync(buf, { level: 9 }));
  fs.unlinkSync(full);
  console.log(`Compressed ${rel} -> ${rel}.gz (${buf.length} -> ${fs.statSync(out).size})`);
}

gzipFile("catalog/cards.json");
gzipFile("market/prices.json");
gzipFile("ranks.json");
