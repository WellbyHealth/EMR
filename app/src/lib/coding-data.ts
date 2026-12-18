// Loads the orthopedic coding reference built from CMS files (scripts/coding/build.mjs). Server only.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type { CodingData } from "./coding";

let cached: CodingData | null = null;

export function codingData(): CodingData {
  if (cached) return cached;
  const file = path.join(process.cwd(), "src/data/coding/ortho.json.gz");
  cached = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString("utf8")) as CodingData;
  return cached;
}
