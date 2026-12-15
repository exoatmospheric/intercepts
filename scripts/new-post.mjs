import fs from "node:fs";
import path from "node:path";

const rawTitle = process.argv.slice(2).join(" ").trim();
if (!rawTitle) {
  console.error('Usage: pnpm new "Your Post Title"');
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const slug = rawTitle
  .toLowerCase()
  .replace(/['"`]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");

const dir = path.join(process.cwd(), "content", "posts");
fs.mkdirSync(dir, { recursive: true });

const filePath = path.join(dir, `${today}-${slug}.md`);
if (fs.existsSync(filePath)) {
  console.error(`File already exists: ${filePath}`);
  process.exit(1);
}

const template = `---
title: "${rawTitle.replaceAll('"', '\\"')}"
date: ${today}
topic: Research
tone: sky
summary: ""
tags: []
featured: false
draft: true
---

## Opening section

Write in standard Markdown. Use fenced callout blocks for subject-toned highlights:

:::moss Key Takeaway
Evidence-linked notes render as full-tone blocks with zero accented borders.
:::
`;

fs.writeFileSync(filePath, template);
console.log(`Created ${path.relative(process.cwd(), filePath)}`);
