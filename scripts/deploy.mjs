import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { buildSite } from "./build.mjs";

const ROOT = process.cwd();
const localConfig = path.join(ROOT, "wrangler.local.jsonc");
const configFile = fs.existsSync(localConfig) ? "wrangler.local.jsonc" : "wrangler.jsonc";

if (!process.env.SITE_URL) {
  try {
    const raw = fs.readFileSync(path.join(ROOT, configFile), "utf8");
    const patterns = [...raw.matchAll(/"pattern"\s*:\s*"([^"/*]+)"/g)].map((m) => m[1]);
    const primary = patterns.find((p) => !p.startsWith("www.")) ?? patterns[0];
    if (primary) process.env.SITE_URL = `https://${primary}`;
  } catch {}
}

buildSite();

console.log(`Deploying via Wrangler using ${configFile}…`);
const bin = path.join(ROOT, "node_modules", ".bin", "wrangler");
const args = ["deploy", "--config", configFile, ...process.argv.slice(2)];
const res = spawnSync(bin, args, { stdio: "inherit" });
process.exit(res.status ?? 1);
