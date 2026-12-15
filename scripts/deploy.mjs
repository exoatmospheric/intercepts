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
    const match = raw.match(/"pattern"\s*:\s*"([^"/*]+)"/);
    if (match) process.env.SITE_URL = `https://${match[1]}`;
  } catch {}
}

buildSite();

console.log(`Deploying via Wrangler using ${configFile}…`);
const bin = path.join(ROOT, "node_modules", ".bin", "wrangler");
const args = ["deploy", "--config", configFile, ...process.argv.slice(2)];
const res = spawnSync(bin, args, { stdio: "inherit" });
process.exit(res.status ?? 1);
