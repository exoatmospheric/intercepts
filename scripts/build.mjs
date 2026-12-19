import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked } from "marked";
import hljs from "highlight.js";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "posts");
const ABOUT_PATH = path.join(ROOT, "content", "about.md");
const PUBLIC_DIR = path.join(ROOT, "public");
const ASSETS_DIR = path.join(ROOT, "src", "assets");
const DIST_DIR = path.join(ROOT, "dist");
const CONFIG_PATH = path.join(ROOT, "site.config.json");

const VALID_TONES = new Set(["moss", "sky", "amber", "plum", "sand", "red", "block", "lime"]);
const TOPIC_DEFAULT_TONES = {
  autonomy: "moss",
  design: "sky",
  "threat intel": "amber",
  research: "plum",
  engineering: "sand",
  offensive: "red",
  "build log": "sky",
};

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function unescapeHtml(str = "") {
  return String(str).replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (match, ent) => {
    const lower = ent.toLowerCase();
    if (lower === "amp") return "&";
    if (lower === "lt") return "<";
    if (lower === "gt") return ">";
    if (lower === "quot") return '"';
    if (lower === "apos") return "'";
    if (lower.startsWith("#x")) {
      const cp = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
    if (lower.startsWith("#")) {
      const cp = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : match;
    }
    return match;
  });
}

function escapeXml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(raw) {
  if (!raw) return "";
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toISOString().slice(0, 10);
}

function formatRssDate(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

function countWords(text) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`[\]()-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function estimateReadTime(text) {
  const words = countWords(text);
  const mins = Math.max(1, Math.ceil(words / 220));
  return `${mins} min read`;
}

function resolveUrl(siteUrl, href) {
  if (!href) return "";
  if (/^https?:\/\//i.test(href)) return href;
  const base = siteUrl.replace(/\/$/, "");
  const clean = href.startsWith("/") ? href : `/${href}`;
  return `${base}${clean}`;
}

function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

function parseImageDimensions(buf) {
  if (!buf || buf.length < 10) return null;

  // PNG
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  // GIF
  if (buf.subarray(0, 6).toString("ascii") === "GIF87a" || buf.subarray(0, 6).toString("ascii") === "GIF89a") {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }

  // WebP
  if (
    buf.length >= 30 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    const chunk = buf.subarray(12, 16).toString("ascii");
    if (chunk === "VP8 " && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X") {
      return {
        width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
        height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
      };
    }
  }

  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < buf.length) {
      while (offset < buf.length && buf[offset] !== 0xff) offset += 1;
      while (offset < buf.length && buf[offset] === 0xff) offset += 1;
      if (offset >= buf.length) break;
      const marker = buf[offset];
      offset += 1;
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > buf.length) break;
      const len = buf.readUInt16BE(offset);
      const isSof =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof && offset + 7 <= buf.length) {
        return { width: buf.readUInt16BE(offset + 3), height: buf.readUInt16BE(offset + 5) };
      }
      if (len < 2) break;
      offset += len;
    }
  }

  return null;
}

const imageDimCache = new Map();

function getImageDimensions(href) {
  if (!href || /^https?:\/\//i.test(href) || !href.startsWith("/")) return null;
  const cleanHref = href.split(/[?#]/)[0];
  if (imageDimCache.has(cleanHref)) return imageDimCache.get(cleanHref);

  let dims = null;
  try {
    const decoded = decodeURIComponent(cleanHref).replace(/^\/+/, "");
    const absPath = path.resolve(PUBLIC_DIR, decoded);
    if (absPath.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(absPath)) {
      const fd = fs.openSync(absPath, "r");
      try {
        const buf = Buffer.alloc(65536);
        const bytesRead = fs.readSync(fd, buf, 0, buf.length, 0);
        dims = parseImageDimensions(buf.subarray(0, bytesRead));
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch {
    dims = null;
  }

  imageDimCache.set(cleanHref, dims);
  return dims;
}

function resolveTone(tone, topic) {
  const t = String(tone || "").toLowerCase().trim();
  if (VALID_TONES.has(t)) return t;
  const mapped = TOPIC_DEFAULT_TONES[String(topic || "").toLowerCase().trim()];
  return mapped || "sky";
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.startsWith(".~") || entry.name === ".DS_Store" || entry.name.endsWith(".swp")) {
      continue;
    }
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Preprocess custom tonal callout blocks:
 *   :::moss Optional Heading
 *   Markdown body...
 *   :::
 */
function preprocessCallouts(md, inlineParser) {
  const regex = /^:::(\w+)(?:[ \t]+([^\n]+))?\n([\s\S]*?)^:::[ \t]*$/gm;
  return md.replace(regex, (_, rawTone, rawTitle, inner) => {
    const tone = VALID_TONES.has(rawTone.toLowerCase()) ? rawTone.toLowerCase() : "amber";
    const head = rawTitle ? `<div class="callout-head">${escapeHtml(rawTitle.trim())}</div>\n` : "";
    const bodyHtml = inlineParser.parse(inner.trim());
    return `\n<div class="callout toned" data-tone="${tone}">\n${head}${bodyHtml}</div>\n`;
  });
}

function renderMarkdown(rawMd) {
  const headings = [];
  const usedIds = new Map();

  const innerMarked = new Marked({ gfm: true, breaks: false });
  const prepared = preprocessCallouts(rawMd, innerMarked);

  const marked = new Marked({ gfm: true, breaks: false });
  const renderer = new marked.Renderer();

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const plain = unescapeHtml(text.replace(/<[^>]+>/g, "")).trim();
    const base = slugify(plain) || "section";
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count + 1}`;
    if (depth === 2 || depth === 3) {
      headings.push({ id, text: plain, depth });
    }
    return `<h${depth} id="${id}">${text}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    const info = (lang || "").trim();
    const parts = info.split(/\s+/);
    const language = (parts[0] || "").toLowerCase();
    const titleMatch = info.match(/title=(?:"([^"]+)"|'([^']+)'|(\S+))/);
    const label = titleMatch ? titleMatch[1] || titleMatch[2] || titleMatch[3] : language || "text";

    let highlighted;
    if (language && hljs.getLanguage(language)) {
      highlighted = hljs.highlight(text, { language }).value;
    } else {
      highlighted = escapeHtml(text);
    }

    return `<div class="code-block">
  <div class="code-bar">
    <span>${escapeHtml(label)}</span>
    <button type="button" class="copy-btn" data-copy-code>Copy</button>
  </div>
  <pre><code class="hljs${language ? ` language-${escapeHtml(language)}` : ""}">${highlighted}</code></pre>
</div>\n`;
  };

  renderer.table = function (token) {
    const headerCells = token.header
      .map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`)
      .join("");
    const bodyRows = token.rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join("")}</tr>`
      )
      .join("\n");
    return `<div class="table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
  };

  renderer.paragraph = function ({ tokens }) {
    if (!tokens.some((t) => t.type === "image")) {
      return `<p>${this.parser.parseInline(tokens)}</p>\n`;
    }
    const out = [];
    let buf = [];
    const flush = () => {
      const html = this.parser.parseInline(buf).trim();
      if (html) out.push(`<p>${html}</p>`);
      buf = [];
    };
    for (const tok of tokens) {
      if (tok.type === "image") {
        flush();
        out.push(this.parser.parseInline([tok]));
      } else {
        buf.push(tok);
      }
    }
    flush();
    return `${out.join("\n")}\n`;
  };

  renderer.image = function ({ href, title, text }) {
    const safeHref = escapeHtml(href || "");
    const safeAlt = escapeHtml(text || "");
    const caption = (title || text || "").trim();
    const dims = getImageDimensions(href || "");
    const dimAttrs = dims ? ` width="${dims.width}" height="${dims.height}"` : "";
    const imgTag = `<img src="${safeHref}" alt="${safeAlt}"${dimAttrs} loading="lazy" decoding="async" />`;
    if (caption) {
      return `<figure>${imgTag}<figcaption>${escapeHtml(caption)}</figcaption></figure>`;
    }
    return imgTag;
  };

  marked.use({ renderer });
  const html = marked.parse(prepared);
  return { html, headings };
}

function renderAvatar(author) {
  if (author.avatarUrl) {
    return `<span class="site-avatar"><img src="${escapeHtml(author.avatarUrl)}" alt="${escapeHtml(author.avatarAlt || author.name)}" width="38" height="38" decoding="async" /></span>`;
  }
  return `<span class="site-avatar" aria-hidden="true"><span>${escapeHtml(author.avatarInitials || "AU")}</span><i class="avatar-pip"></i></span>`;
}

function renderSocialLinks(social = {}) {
  const links = [];
  if (social.github) {
    links.push(
      `<a href="${escapeHtml(social.github)}" class="sq-btn sq-icon" target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.26 5.68.42.36.79 1.07.79 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>
          </a>`
    );
  }
  if (social.linkedin) {
    links.push(
      `<a href="${escapeHtml(social.linkedin)}" class="sq-btn sq-icon" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.48 2.48 0 1 0 0 4.96 2.48 2.48 0 0 0 0-4.96ZM2.75 9.75h4.46V21.5H2.75V9.75Zm7.24 0h4.28v1.61h.06c.6-1.13 2.05-2.32 4.22-2.32 4.52 0 5.35 2.97 5.35 6.84v5.62h-4.46v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.91 1.3-1.91 2.63v5.07h-4.46V9.75Z"/></svg>
          </a>`
    );
  }
  return links.join("\n          ");
}

function buildAuthorSchema(config, authorName) {
  const name = authorName || config.author?.name || config.title;
  const isSiteAuthor = !authorName || authorName === config.author?.name;
  const schema = {
    "@type": "Person",
    name,
  };
  if (isSiteAuthor) {
    schema.url = resolveUrl(config.siteUrl, "/about/");
    if (config.author?.role) schema.jobTitle = config.author.role;
    if (config.author?.avatarUrl) schema.image = resolveUrl(config.siteUrl, config.author.avatarUrl);
    const sameAs = Object.values(config.social || {}).filter(Boolean);
    if (sameAs.length > 0) schema.sameAs = sameAs;
  }
  return schema;
}

function renderLayout({
  config,
  pageTitle,
  description,
  canonicalPath,
  activeNav,
  ogType = "website",
  ogImage,
  ogImageAlt,
  articleMeta,
  jsonLd,
  noindex = false,
  body,
}) {
  const fullTitle = pageTitle ? `${pageTitle} · ${config.title}` : `${config.title} · ${config.subtitle}`;
  const metaDesc = description || config.description;
  const canonicalUrl = canonicalPath ? resolveUrl(config.siteUrl, canonicalPath) : "";
  const defaultTheme = config.defaultTheme === "light" ? "light" : "dark";
  const faviconHref = config.favicon || "/static_img/crest-lime-clean.svg";
  const faviconType = faviconHref.endsWith(".svg") ? ' type="image/svg+xml"' : "";

  const resolvedOgImageHref = ogImage || config.ogImage || config.author?.avatarUrl || "";
  const resolvedOgImageUrl = resolvedOgImageHref ? resolveUrl(config.siteUrl, resolvedOgImageHref) : "";
  const resolvedOgImageAlt = ogImageAlt || (ogImage ? pageTitle || config.title : config.ogImageAlt || config.title);
  const ogDims = getImageDimensions(resolvedOgImageHref);
  const twitterCard =
    ogDims && ogDims.width >= 600 && ogDims.width / ogDims.height >= 1.4
      ? "summary_large_image"
      : "summary";

  const articleTags =
    ogType === "article" && articleMeta
      ? [
          articleMeta.publishedTime
            ? `  <meta property="article:published_time" content="${escapeHtml(articleMeta.publishedTime)}" />`
            : "",
          articleMeta.modifiedTime
            ? `  <meta property="article:modified_time" content="${escapeHtml(articleMeta.modifiedTime)}" />`
            : "",
          articleMeta.author
            ? `  <meta property="article:author" content="${escapeHtml(articleMeta.author)}" />`
            : "",
          articleMeta.section
            ? `  <meta property="article:section" content="${escapeHtml(articleMeta.section)}" />`
            : "",
          ...(articleMeta.tags || []).map(
            (t) => `  <meta property="article:tag" content="${escapeHtml(t)}" />`
          ),
        ].filter(Boolean)
      : [];

  const ogImageTags = resolvedOgImageUrl
    ? [
        `  <meta property="og:image" content="${escapeHtml(resolvedOgImageUrl)}" />`,
        ogDims ? `  <meta property="og:image:width" content="${ogDims.width}" />` : "",
        ogDims ? `  <meta property="og:image:height" content="${ogDims.height}" />` : "",
        resolvedOgImageAlt
          ? `  <meta property="og:image:alt" content="${escapeHtml(resolvedOgImageAlt)}" />`
          : "",
      ].filter(Boolean)
    : [];

  const twitterImageTags = resolvedOgImageUrl
    ? [
        `  <meta name="twitter:image" content="${escapeHtml(resolvedOgImageUrl)}" />`,
        resolvedOgImageAlt
          ? `  <meta name="twitter:image:alt" content="${escapeHtml(resolvedOgImageAlt)}" />`
          : "",
      ].filter(Boolean)
    : [];

  const jsonLdTag = jsonLd
    ? `  <script type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`
    : "";

  const extraHeadLines = [
    noindex ? `  <meta name="robots" content="noindex, follow" />` : "",
    canonicalUrl ? `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : "",
    `  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.title)}" href="/rss.xml" />`,
    `  <meta property="og:site_name" content="${escapeHtml(config.title)}" />`,
    `  <meta property="og:locale" content="en_US" />`,
    `  <meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
    `  <meta property="og:description" content="${escapeHtml(metaDesc)}" />`,
    `  <meta property="og:type" content="${escapeHtml(ogType)}" />`,
    canonicalUrl ? `  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />` : "",
    ...ogImageTags,
    ...articleTags,
    `  <meta name="twitter:card" content="${twitterCard}" />`,
    `  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`,
    `  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />`,
    ...twitterImageTags,
    jsonLdTag,
  ]
    .filter(Boolean)
    .join("\n");

  const navItems = [
    { key: "home", label: "Intercepts", href: "/" },
    { key: "topics", label: "Topics", href: "/topics/" },
    { key: "series", label: "Series", href: "/series/" },
    { key: "about", label: "About", href: "/about/" },
    { key: "rss", label: "RSS", href: "/rss.xml" },
  ];

  const drawerSocialLinks = [
    config.social?.github
      ? `<a href="${escapeHtml(config.social.github)}" class="drawer-util-btn" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
      : "",
    config.social?.linkedin
      ? `<a href="${escapeHtml(config.social.linkedin)}" class="drawer-util-btn" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`
      : "",
  ]
    .filter(Boolean)
    .join("\n                ");

  return `<!doctype html>
<html lang="en" data-theme="${defaultTheme}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="icon" href="${escapeHtml(faviconHref)}"${faviconType} />
${extraHeadLines}
  <meta name="theme-color" content="${defaultTheme === "light" ? "#ebe9ed" : "#111215"}" />
  <link rel="preload" href="/fonts/instrument-sans-var-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/pixelify-sans-var-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/ibm-plex-mono-400-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/assets/theme.css" />
  <script>
    try {
      var saved = localStorage.getItem("site-theme");
      if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
    } catch (e) {}
  </script>
</head>
<body>
  <header class="site-top" data-site-header>
    <div class="shell-wrap">
      <div class="brand-row">
        <a href="/" class="brand-link" aria-label="${escapeHtml(config.title)} home">
          ${renderAvatar(config.author)}
          <span class="wordmark">
            <span class="wordmark-title">${escapeHtml(config.title)}</span>
            <span class="wordmark-sub">${escapeHtml(config.subtitle)}</span>
          </span>
        </a>

        <nav class="site-nav" aria-label="Primary navigation">
          ${navItems
            .map(
              (item) =>
                `<a href="${item.href}" class="nav-link"${item.key === activeNav ? ' aria-current="page"' : ""}>${item.label}</a>`
            )
            .join("\n          ")}
        </nav>

        <div class="top-actions">
          <button type="button" class="search-btn" data-open-cmd aria-label="Search posts">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
            <span class="search-label">Search posts…</span>
            <span class="kbd">⌘K</span>
          </button>
          <span class="top-social">
            ${renderSocialLinks(config.social)}
          </span>
          <button type="button" class="sq-btn top-theme-btn" data-theme-toggle aria-label="Toggle light or dark theme">
            <span data-theme-label>${defaultTheme === "light" ? "Dark" : "Light"}</span>
          </button>
          <button type="button" class="sq-btn menu-toggle" data-menu-toggle aria-expanded="false" aria-controls="site-drawer" aria-label="Toggle navigation menu">
            <span class="menu-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="menu-toggle-label">Menu</span>
          </button>
        </div>
      </div>
    </div>

    <div class="nav-drawer" id="site-drawer" data-nav-drawer aria-hidden="true" inert>
      <div class="nav-drawer-clip">
        <div class="shell-wrap">
          <div class="nav-drawer-panel">
            <nav class="nav-drawer-links" aria-label="Mobile navigation">
              ${navItems
                .map(
                  (item, idx) =>
                    `<a href="${item.href}" class="drawer-link"${item.key === activeNav ? ' aria-current="page"' : ""}>
                <span class="drawer-num pixel">${String(idx + 1).padStart(2, "0")}</span>
                <span class="drawer-label">${item.label}</span>
                <span class="drawer-arrow" aria-hidden="true">→</span>
              </a>`
                )
                .join("\n              ")}
            </nav>
            <div class="nav-drawer-foot">
              <div class="nav-drawer-social">
                ${drawerSocialLinks}
              </div>
              <button type="button" class="drawer-util-btn" data-theme-toggle aria-label="Toggle light or dark theme">
                <span>Theme</span>
                <strong data-theme-label>${defaultTheme === "light" ? "Dark" : "Light"}</strong>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
  <div class="nav-scrim" data-nav-scrim hidden aria-hidden="true"></div>

  <main class="shell-wrap" id="top">
    ${body}
  </main>

  <div class="modal-scrim" id="cmd-scrim" hidden role="dialog" aria-modal="true" aria-label="Search posts">
    <div class="cmd-panel">
      <div class="cmd-input-row">
        <span class="mono" style="font-size:12px;opacity:0.7">SEARCH</span>
        <input type="search" id="cmd-input" placeholder="Filter posts by title, topic, tag, or summary…" autocomplete="off" />
        <span class="mono" style="font-size:11px;opacity:0.65">ESC</span>
      </div>
      <div class="cmd-list" id="cmd-list"></div>
      <div class="cmd-foot">
        <span>SEARCH ARCHIVE</span>
        <span>↑↓ NAVIGATE · ↵ OPEN</span>
      </div>
    </div>
  </div>

  <script src="/assets/app.js" defer></script>
</body>
</html>
`;
}

function renderPostCard(post) {
  return `<a href="${post.url}" class="card" data-post-card data-post-topic="${escapeHtml(post.topic)}">
  <div class="card-meta">
    <span class="tag" data-tone="${post.tone}">${escapeHtml(post.topic)}</span>
    <time class="meta-date" datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>
  </div>
  <h3 class="card-title">${escapeHtml(post.title)}</h3>
  <p class="card-dek">${escapeHtml(post.summary)}</p>
  <div class="card-foot">
    <span>${escapeHtml(post.num)} / ${escapeHtml(post.readTime.toUpperCase())}</span>
    <span class="card-arrow" aria-hidden="true">→</span>
  </div>
</a>`;
}

function renderHomePage(config, posts, topics) {
  const featured = posts.find((p) => p.featured) || posts[0];
  const latestUrl = featured ? featured.url : "/";
  const focus = config.focusCard;

  const leadHtml = featured
    ? `<div class="dispatch-lead">
        <a href="${featured.url}" class="card card-feature">
          <div>
            <div class="card-meta">
              <span class="tag" data-tone="${featured.tone}">Featured · ${escapeHtml(featured.topic)}</span>
              <span class="meta-date"><time datetime="${escapeHtml(featured.date)}">${escapeHtml(featured.date)}</time> / ${escapeHtml(featured.readTime.toUpperCase())}</span>
            </div>
            <h2 class="card-title">${escapeHtml(featured.title)}</h2>
            <p class="card-dek">${escapeHtml(featured.summary)}</p>
          </div>
          <div class="card-foot">
            <span>${featured.series ? `SERIES: ${escapeHtml(featured.series.toUpperCase())}` : `INTERCEPT ${featured.num}`}</span>
            <span class="card-arrow" aria-hidden="true">Read intercept →</span>
          </div>
        </a>

        <div class="dispatch-side-stack">
          <div class="toned" data-tone="${resolveTone(focus.tone, "")}" style="padding:22px 24px">
            <div class="callout-head">${escapeHtml(focus.kicker)}</div>
            <h3 style="margin:0 0 8px;font:600 18px/1.2 var(--font-sans);letter-spacing:-0.02em">
              ${escapeHtml(focus.title)}
            </h3>
            <p style="margin:0;font-size:14px;line-height:1.5;opacity:0.9">
              ${escapeHtml(focus.body)}
            </p>
          </div>
          <div class="stat-grid">
            <div class="stat-box toned" data-tone="moss">
              <div class="stat-val">${String(posts.length).padStart(2, "0")}</div>
              <div class="stat-lbl">${posts.length === 1 ? "Intercept" : "Intercepts"}</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${String(topics.length).padStart(2, "0")}</div>
              <div class="stat-lbl">${topics.length === 1 ? "Topic" : "Topics"}</div>
            </div>
          </div>
        </div>
      </div>`
    : "";

  const filterButtons = ["All", ...topics]
    .map(
      (t) =>
        `<button type="button" class="filter-btn" data-topic-filter="${escapeHtml(t)}" aria-pressed="${t === "All"}">${escapeHtml(t)}</button>`
    )
    .join("");

  const body = `
    <section class="hero-stage" aria-label="Introduction">
      <canvas class="hero-canvas" aria-hidden="true"></canvas>
      <div class="hero-content">
        <h1 class="hero-headline">
          ${escapeHtml(config.hero.line1)}<br />
          <span class="hero-punch">${escapeHtml(config.hero.punchline)}</span><span class="hero-caret" aria-hidden="true"></span>
        </h1>
        <p class="hero-dek">${escapeHtml(config.hero.subtitle)}</p>
        <div class="hero-bar">
          <a href="${latestUrl}" class="btn-lime">${escapeHtml(config.hero.ctaLabel)}</a>
          <div class="meta-strip">
            <span>${String(posts.length).padStart(2, "0")} PUBLISHED</span>
            <span>${topics.length} ${topics.length === 1 ? "TOPIC" : "TOPICS"}</span>
          </div>
        </div>
      </div>
    </section>

    ${leadHtml}

    <div class="section-bar">
      <h2 class="section-title">All intercepts</h2>
      <div class="filter-group" role="group" aria-label="Filter intercepts by topic">
        ${filterButtons}
      </div>
    </div>

    <div class="dispatch-grid">
      ${posts.map(renderPostCard).join("\n")}
    </div>
  `;

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: config.title,
    url: resolveUrl(config.siteUrl, "/"),
    description: config.description,
    inLanguage: "en",
    author: buildAuthorSchema(config),
  };

  return renderLayout({
    config,
    pageTitle: "",
    description: config.description,
    canonicalPath: "/",
    activeNav: "home",
    jsonLd: homeJsonLd,
    body,
  });
}

function renderPostPage(config, post, prevPost, nextPost) {
  let h2Count = 0;
  const tocHtml =
    post.headings.length > 0
      ? `<div class="rail-card">
          <h3 class="rail-head">On this page</h3>
          <nav class="toc-list" aria-label="Table of contents">
            ${post.headings
              .map((h, i) => {
                const prefix =
                  h.depth === 2 ? `${String(++h2Count).padStart(2, "0")} · ` : "";
                return `<a href="#${h.id}" class="toc-link depth-${h.depth}${i === 0 ? " is-active" : ""}">${prefix}${escapeHtml(h.text)}</a>`;
              })
              .join("\n            ")}
          </nav>
        </div>`
      : "";

  const metaLines = [
    post.series ? `Series: ${escapeHtml(post.series)}` : null,
    `Published: <time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time>`,
    post.updated ? `Updated: <time datetime="${escapeHtml(post.updated)}">${escapeHtml(post.updated)}</time>` : null,
    `Reading time: ${escapeHtml(post.readTime)}`,
  ]
    .filter(Boolean)
    .join("<br />");

  const tagsHtml =
    post.tags.length > 0
      ? `<div class="rail-card">
          <h3 class="rail-head">Tags</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <span class="tag" data-tone="${post.tone}">${escapeHtml(post.topic)}</span>
            ${post.tags
              .filter((t) => t.toLowerCase() !== post.topic.toLowerCase())
              .map((t) => `<span class="tag tag-quiet">${escapeHtml(t)}</span>`)
              .join("")}
          </div>
        </div>`
      : "";

  const navHtml =
    prevPost || nextPost
      ? `<nav class="post-nav" aria-label="Adjacent intercepts">
          ${
            prevPost
              ? `<a href="${prevPost.url}" class="post-nav-card">
                  <span class="post-nav-label">← Older intercept</span>
                  <span class="post-nav-title">${escapeHtml(prevPost.title)}</span>
                </a>`
              : `<div></div>`
          }
          ${
            nextPost
              ? `<a href="${nextPost.url}" class="post-nav-card is-next">
                  <span class="post-nav-label">Newer intercept →</span>
                  <span class="post-nav-title">${escapeHtml(nextPost.title)}</span>
                </a>`
              : `<div></div>`
          }
        </nav>`
      : "";

  const seriesBadges = post.series
    ? `<div class="meta-strip">
        <span>SERIES: ${escapeHtml(post.series)}</span>
        ${post.seriesOrder ? `<span>PART ${String(post.seriesOrder).padStart(2, "0")}</span>` : ""}
      </div>`
    : "";

  const authorName = post.author || config.author.name;
  const isSiteAuthor = !post.author || post.author === config.author.name;
  const authorBlockHtml = isSiteAuthor
    ? `<a href="/about/" class="post-author post-author-link" title="About ${escapeHtml(authorName)}">
            ${renderAvatar(config.author)}
            <div class="post-author-meta">
              <strong>${escapeHtml(authorName)}</strong>
              <span>${escapeHtml(config.author.role)}</span>
            </div>
          </a>`
    : `<div class="post-author">
            ${renderAvatar(config.author)}
            <div class="post-author-meta">
              <strong>${escapeHtml(authorName)}</strong>
              <span>${escapeHtml(config.author.role)}</span>
            </div>
          </div>`;

  const body = `
    <div class="post-shell">
      <header class="post-masthead">
        <div class="card-meta" style="margin-bottom:0">
          <span class="tag" data-tone="${post.tone}">${escapeHtml(post.topic)}</span>
          <span class="meta-date"><time datetime="${escapeHtml(post.date)}">${escapeHtml(post.date)}</time> / ${escapeHtml(post.readTime.toUpperCase())} / INTERCEPT ${post.num}</span>
        </div>
        <h1>${escapeHtml(post.title)}</h1>
        ${post.summary ? `<p class="post-masthead-dek">${escapeHtml(post.summary)}</p>` : ""}
        <div class="post-byline">
          ${authorBlockHtml}
          ${seriesBadges}
        </div>
      </header>

      <div class="prose-layout">
        <article class="prose-sheet">
          ${post.html}
        </article>

        <aside class="prose-rail" aria-label="Article context">
          ${tocHtml}
          <div class="toned" data-tone="amber" style="padding:20px">
            <div class="callout-head">Intercept Details</div>
            <p style="margin:0;font:400 12.5px/1.6 var(--font-mono)">${metaLines}</p>
          </div>
          ${tagsHtml}
          <a href="/" class="sq-btn" style="width:100%;justify-content:space-between;padding:0 16px;height:42px">
            <span>← All intercepts</span>
            <span class="mono">/</span>
          </a>
        </aside>
      </div>

      ${navHtml}
    </div>
  `;

  const postUrl = resolveUrl(config.siteUrl, post.url);
  const postImageHref = post.ogImage || config.ogImage || config.author?.avatarUrl || "";
  const postImageUrl = postImageHref ? resolveUrl(config.siteUrl, postImageHref) : "";
  const postJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary || config.description,
    url: postUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postUrl,
    },
    datePublished: post.date,
    dateModified: post.updated || post.date,
    inLanguage: "en",
    articleSection: post.topic,
    wordCount: post.wordCount,
    author: buildAuthorSchema(config, post.author),
    publisher: buildAuthorSchema(config),
  };
  if (postImageUrl) postJsonLd.image = postImageUrl;
  if (post.tags.length > 0) postJsonLd.keywords = post.tags;

  return renderLayout({
    config,
    pageTitle: post.title,
    description: post.summary,
    canonicalPath: post.url,
    activeNav: "home",
    ogType: "article",
    ogImage: post.ogImage,
    ogImageAlt: post.ogImage ? post.ogImageAlt || post.title : "",
    articleMeta: {
      publishedTime: post.date,
      modifiedTime: post.updated || "",
      author: post.author || config.author?.name || "",
      section: post.topic,
      tags: post.tags,
    },
    jsonLd: postJsonLd,
    body,
  });
}

function renderTopicsPage(config, posts, topics) {
  const sections = topics
    .map((topic) => {
      const items = posts.filter((p) => p.topic === topic);
      const tone = items[0]?.tone || "sky";
      return `<section>
        <div class="group-head">
          <span class="tag" data-tone="${tone}">${escapeHtml(topic)}</span>
          <span class="meta-date">${items.length} ${items.length === 1 ? "INTERCEPT" : "INTERCEPTS"}</span>
        </div>
        <div class="dispatch-grid">
          ${items.map(renderPostCard).join("\n")}
        </div>
      </section>`;
    })
    .join("\n");

  const body = `
    <header class="page-masthead">
      <h1>Topics</h1>
      <p>Browse all research notes, build logs, and essays organized by subject area.</p>
    </header>
    <div class="group-stack">${sections}</div>
  `;

  const topicsDesc = `Topics covered on ${config.title}.`;
  return renderLayout({
    config,
    pageTitle: "Topics",
    description: topicsDesc,
    canonicalPath: "/topics/",
    activeNav: "topics",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Topics · ${config.title}`,
      description: topicsDesc,
      url: resolveUrl(config.siteUrl, "/topics/"),
      inLanguage: "en",
      isPartOf: {
        "@type": "WebSite",
        name: config.title,
        url: resolveUrl(config.siteUrl, "/"),
      },
    },
    body,
  });
}

function renderSeriesPage(config, posts) {
  const seriesMap = new Map();
  for (const post of posts) {
    if (!post.series) continue;
    if (!seriesMap.has(post.series)) seriesMap.set(post.series, []);
    seriesMap.get(post.series).push(post);
  }

  const sections = [...seriesMap.entries()]
    .map(([name, items]) => {
      items.sort((a, b) => (a.seriesOrder || 999) - (b.seriesOrder || 999) || a.date.localeCompare(b.date));
      const tone = items[0]?.tone || "moss";
      return `<section>
        <div class="group-head">
          <span class="tag" data-tone="${tone}">${escapeHtml(name)}</span>
          <span class="meta-date">${items.length} ${items.length === 1 ? "PART" : "PARTS"}</span>
        </div>
        <div class="dispatch-grid">
          ${items.map(renderPostCard).join("\n")}
        </div>
      </section>`;
    })
    .join("\n");

  const empty = `<div class="empty-well">
    <div class="empty-tile">00</div>
    <div>
      <h2 style="margin:0 0 6px;font:600 20px/1.2 var(--font-sans)">No multi-part series published yet</h2>
      <p style="margin:0;color:var(--ink-secondary)">Add <code>series</code> and <code>seriesOrder</code> to any post's frontmatter to group related intercepts here.</p>
    </div>
  </div>`;

  const body = `
    <header class="page-masthead">
      <h1>Series</h1>
      <p>Multi-part deep dives and ongoing build logs grouped in sequence.</p>
    </header>
    <div class="group-stack">${sections || empty}</div>
  `;

  const seriesDesc = `Multi-part series on ${config.title}.`;
  return renderLayout({
    config,
    pageTitle: "Series",
    description: seriesDesc,
    canonicalPath: "/series/",
    activeNav: "series",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Series · ${config.title}`,
      description: seriesDesc,
      url: resolveUrl(config.siteUrl, "/series/"),
      inLanguage: "en",
      isPartOf: {
        "@type": "WebSite",
        name: config.title,
        url: resolveUrl(config.siteUrl, "/"),
      },
    },
    body,
  });
}

function loadAboutPage(config) {
  if (fs.existsSync(ABOUT_PATH)) {
    const raw = fs.readFileSync(ABOUT_PATH, "utf8");
    const { data, content } = matter(raw);
    const { html, headings } = renderMarkdown(content);
    return {
      title: String(data.title || "About the Author"),
      summary: String(data.summary || data.description || config.subtitle || config.description || ""),
      tone: resolveTone(data.tone, "autonomy"),
      updated: data.updated ? formatDate(data.updated) : "",
      html,
      headings,
    };
  }

  const fallbackMd = `## Background\n\n${config.author?.name || config.title}${config.author?.role ? ` is a ${config.author.role}.` : "."}\n\n${config.description || ""}`;
  const { html, headings } = renderMarkdown(fallbackMd);
  return {
    title: "About the Author",
    summary: config.subtitle || config.description || "",
    tone: "moss",
    updated: "",
    html,
    headings,
  };
}

function renderAboutPage(config, about, posts, topics) {
  let h2Count = 0;
  const tocHtml =
    about.headings.length > 0
      ? `<div class="rail-card">
          <h3 class="rail-head">On this page</h3>
          <nav class="toc-list" aria-label="Table of contents">
            ${about.headings
              .map((h, i) => {
                const prefix =
                  h.depth === 2 ? `${String(++h2Count).padStart(2, "0")} · ` : "";
                return `<a href="#${h.id}" class="toc-link depth-${h.depth}${i === 0 ? " is-active" : ""}">${prefix}${escapeHtml(h.text)}</a>`;
              })
              .join("\n            ")}
          </nav>
        </div>`
      : "";

  const socialButtons = [];
  if (config.social?.github) {
    socialButtons.push(
      `<a href="${escapeHtml(config.social.github)}" class="sq-btn" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
    );
  }
  if (config.social?.linkedin) {
    socialButtons.push(
      `<a href="${escapeHtml(config.social.linkedin)}" class="sq-btn" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`
    );
  }
  socialButtons.push(`<a href="/rss.xml" class="sq-btn">RSS</a>`);

  const focus = config.focusCard;
  const focusHtml = focus
    ? `<div class="toned" data-tone="${resolveTone(focus.tone, "")}" style="padding:20px">
          <div class="callout-head">${escapeHtml(focus.kicker)}</div>
          <h3 style="margin:0 0 8px;font:600 17px/1.2 var(--font-sans);letter-spacing:-0.02em">
            ${escapeHtml(focus.title)}
          </h3>
          <p style="margin:0;font-size:13.5px;line-height:1.55;opacity:0.9">
            ${escapeHtml(focus.body)}
          </p>
        </div>`
    : "";

  const authorPosts = posts.filter((p) => !p.author || p.author === config.author?.name);
  const recentPosts = authorPosts.slice(0, 3);
  const recentHtml =
    recentPosts.length > 0
      ? `<section class="about-recent" aria-label="Recent intercepts">
          <div class="section-bar">
            <h2 class="section-title">Recent intercepts</h2>
            <a href="/" class="sq-btn">All intercepts →</a>
          </div>
          <div class="dispatch-grid">
            ${recentPosts.map(renderPostCard).join("\n")}
          </div>
        </section>`
      : "";

  const body = `
    <div class="post-shell">
      <header class="post-masthead">
        <div class="card-meta" style="margin-bottom:0">
          <span class="tag" data-tone="${about.tone}">Author Profile</span>
          <span class="meta-date">${String(authorPosts.length).padStart(2, "0")} ${authorPosts.length === 1 ? "INTERCEPT" : "INTERCEPTS"} / ${topics.length} ${topics.length === 1 ? "TOPIC" : "TOPICS"}</span>
        </div>
        <h1>${escapeHtml(about.title)}</h1>
        ${about.summary ? `<p class="post-masthead-dek">${escapeHtml(about.summary)}</p>` : ""}
        <div class="post-byline">
          <div class="post-author about-author">
            ${renderAvatar(config.author)}
            <div class="post-author-meta">
              <strong>${escapeHtml(config.author.name)}</strong>
              <span>${escapeHtml(config.author.role)}</span>
            </div>
          </div>
          <div class="about-actions">
            ${socialButtons.join("\n            ")}
          </div>
        </div>
      </header>

      <div class="prose-layout">
        <article class="prose-sheet">
          ${about.html}
        </article>

        <aside class="prose-rail" aria-label="Author context">
          ${tocHtml}
          ${focusHtml}
          <div class="stat-grid">
            <div class="stat-box toned" data-tone="moss">
              <div class="stat-val">${String(authorPosts.length).padStart(2, "0")}</div>
              <div class="stat-lbl">${authorPosts.length === 1 ? "Intercept" : "Intercepts"}</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${String(topics.length).padStart(2, "0")}</div>
              <div class="stat-lbl">${topics.length === 1 ? "Topic" : "Topics"}</div>
            </div>
          </div>
          <a href="/" class="sq-btn" style="width:100%;justify-content:space-between;padding:0 16px;height:42px">
            <span>← All intercepts</span>
            <span class="mono">/</span>
          </a>
        </aside>
      </div>

      ${recentHtml}
    </div>
  `;

  const aboutDesc = about.summary || `About ${config.author?.name || config.title}.`;
  return renderLayout({
    config,
    pageTitle: about.title,
    description: aboutDesc,
    canonicalPath: "/about/",
    activeNav: "about",
    ogType: "profile",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      name: `${about.title} · ${config.title}`,
      description: aboutDesc,
      url: resolveUrl(config.siteUrl, "/about/"),
      inLanguage: "en",
      mainEntity: buildAuthorSchema(config),
      isPartOf: {
        "@type": "WebSite",
        name: config.title,
        url: resolveUrl(config.siteUrl, "/"),
      },
    },
    body,
  });
}

function renderNotFoundPage(config) {
  const body = `
    <div class="empty-well">
      <div class="empty-tile">404</div>
      <div>
        <h1 style="margin:0 0 8px;font:600 26px/1.15 var(--font-sans);letter-spacing:-0.025em">Intercept not found</h1>
        <p style="margin:0 0 18px;color:var(--ink-secondary)">The requested route does not exist or has moved.</p>
        <a href="/" class="btn-lime">← Return to index</a>
      </div>
    </div>
  `;

  return renderLayout({
    config,
    pageTitle: "Not Found",
    description: "Page not found.",
    canonicalPath: null,
    activeNav: "",
    noindex: true,
    body,
  });
}

function renderRss(config, posts) {
  const base = config.siteUrl.replace(/\/$/, "");
  const items = posts
    .map(
      (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(base + p.url)}</link>
      <guid isPermaLink="true">${escapeXml(base + p.url)}</guid>
      <pubDate>${formatRssDate(p.date)}</pubDate>
      <category>${escapeXml(p.topic)}</category>
      <description>${escapeXml(p.summary)}</description>
    </item>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(config.title)}</title>
    <link>${escapeXml(base)}/</link>
    <description>${escapeXml(config.description)}</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(base)}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

function renderSitemap(config, posts, aboutLastMod) {
  const base = config.siteUrl.replace(/\/$/, "");
  const latestMod = posts
    .map((p) => p.updated || p.date)
    .filter(Boolean)
    .sort()
    .pop();
  const urls = [
    { loc: `${base}/`, lastmod: latestMod },
    { loc: `${base}/topics/`, lastmod: latestMod },
    { loc: `${base}/series/`, lastmod: latestMod },
    { loc: `${base}/about/`, lastmod: aboutLastMod || latestMod },
    ...posts.map((p) => ({ loc: `${base}${p.url}`, lastmod: p.updated || p.date })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ""}</url>`
  )
  .join("\n")}
</urlset>
`;
}

function renderRobotsTxt(config) {
  const sitemapUrl = resolveUrl(config.siteUrl, "/sitemap.xml");
  return `User-agent: *
Allow: /

Sitemap: ${sitemapUrl}
`;
}

export function buildSite() {
  const start = performance.now();
  imageDimCache.clear();
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  if (process.env.SITE_URL) {
    config.siteUrl = process.env.SITE_URL;
  }
  const includeDrafts = process.env.INCLUDE_DRAFTS === "1" || process.argv.includes("--drafts");

  // Clean dist/
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(DIST_DIR);

  // Copy static assets
  copyDir(PUBLIC_DIR, DIST_DIR);
  copyDir(ASSETS_DIR, path.join(DIST_DIR, "assets"));

  // Load & compile Markdown posts
  const files = fs.existsSync(CONTENT_DIR)
    ? fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md"))
    : [];

  const parsed = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
    const { data, content } = matter(raw);
    if (data.draft && !includeDrafts) continue;

    const slug = data.slug ? slugify(data.slug) : slugify(file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, ""));
    const topic = String(data.topic || "Notes").trim();
    const tone = resolveTone(data.tone, topic);
    const date = formatDate(data.date);
    const updated = data.updated ? formatDate(data.updated) : "";
    const wordCount = countWords(content);
    const { html, headings } = renderMarkdown(content);

    parsed.push({
      slug,
      url: `/posts/${slug}/`,
      title: String(data.title || slug),
      summary: String(data.summary || data.description || ""),
      date,
      updated,
      topic,
      tone,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      series: data.series ? String(data.series) : "",
      seriesOrder: data.seriesOrder ? Number(data.seriesOrder) : null,
      author: data.author ? String(data.author) : "",
      ogImage: data.ogImage || data.image ? String(data.ogImage || data.image) : "",
      ogImageAlt: data.ogImageAlt || data.imageAlt ? String(data.ogImageAlt || data.imageAlt) : "",
      featured: Boolean(data.featured),
      wordCount,
      readTime: data.readTime ? String(data.readTime) : estimateReadTime(content),
      html,
      headings,
    });
  }

  // Assign stable chronological dispatch numbers (01 = oldest, highest = newest)
  parsed.sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  parsed.forEach((p, idx) => {
    p.num = String(idx + 1).padStart(2, "0");
  });

  // Sort newest-first for display
  const posts = [...parsed].reverse();
  const topics = [...new Set(posts.map((p) => p.topic))];

  // Load About page
  const about = loadAboutPage(config);

  // Write index, topics, series, about, 404
  fs.writeFileSync(path.join(DIST_DIR, "index.html"), renderHomePage(config, posts, topics));

  ensureDir(path.join(DIST_DIR, "topics"));
  fs.writeFileSync(path.join(DIST_DIR, "topics", "index.html"), renderTopicsPage(config, posts, topics));

  ensureDir(path.join(DIST_DIR, "series"));
  fs.writeFileSync(path.join(DIST_DIR, "series", "index.html"), renderSeriesPage(config, posts));

  ensureDir(path.join(DIST_DIR, "about"));
  fs.writeFileSync(path.join(DIST_DIR, "about", "index.html"), renderAboutPage(config, about, posts, topics));

  fs.writeFileSync(path.join(DIST_DIR, "404.html"), renderNotFoundPage(config));

  // Write individual post pages
  posts.forEach((post, i) => {
    const nextPost = i > 0 ? posts[i - 1] : null; // newer
    const prevPost = i < posts.length - 1 ? posts[i + 1] : null; // older
    const outDir = path.join(DIST_DIR, "posts", post.slug);
    ensureDir(outDir);
    fs.writeFileSync(path.join(outDir, "index.html"), renderPostPage(config, post, prevPost, nextPost));
  });

  // Write RSS, sitemap, robots.txt, and client search index
  fs.writeFileSync(path.join(DIST_DIR, "rss.xml"), renderRss(config, posts));
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), renderSitemap(config, posts, about.updated));
  fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), renderRobotsTxt(config));

  const searchIndex = posts.map((p) => ({
    num: p.num,
    title: p.title,
    summary: p.summary,
    topic: p.topic,
    tone: p.tone,
    tags: p.tags,
    date: p.date,
    readTime: p.readTime,
    url: p.url,
  }));
  fs.writeFileSync(path.join(DIST_DIR, "search-index.json"), JSON.stringify(searchIndex));

  const elapsed = (performance.now() - start).toFixed(1);
  console.log(`Built ${posts.length} posts (${topics.length} topics) → dist/ in ${elapsed}ms`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildSite();
}
