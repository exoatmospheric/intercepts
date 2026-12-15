# Static Markdown Blog

Minimal-overhead static Markdown blog deployed to Cloudflare Workers Static Assets via Wrangler.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open `http://127.0.0.1:4321` — edits to `content/`, `src/`, `public/`, or `site.config.json` automatically rebuild `dist/`.

## Writing a Post

Scaffold a new Markdown post:

```bash
pnpm new "My Post Title"
```

This creates `content/posts/YYYY-MM-DD-my-post-title.md` with YAML frontmatter:

```markdown
---
title: "Post Title"
date: 2026-12-15
topic: Research
tone: sky          # moss | sky | amber | plum | sand | red | block
summary: "Short editorial summary shown on cards and mastheads."
tags: [research, defense]
series: "Optional Series Name"
seriesOrder: 1
featured: false
draft: false
---
```

### Subject-Toned Callouts in Markdown

Use fenced `:::<tone> <Heading>` blocks for full-fill tonal callouts:

```markdown
:::moss Verification Complete
Checked across four internal telemetry sources before publication.
:::
```

Supported tones: `moss`, `sky`, `amber`, `plum`, `sand`, `red`, `block`, `lime`.

### Images & Code Blocks

Drop images anywhere in `public/` and reference them with a leading `/`. Alt text (or an optional title) automatically renders as a centered mono caption underneath, and every post image supports click-to-enlarge:

```markdown
![Architecture overview](/post_images/architecture.png)
```

Code blocks support optional titles and one-click copy:

```markdown
```ts title="src/example.ts"
console.log("hello");
```
```

## Configuring Site & User Avatar

Edit [site.config.json](site.config.json):

- **Image avatar:** Drop your image in `public/static_img/` and set `"avatarUrl": "/static_img/your-image.png"` under `author`.
- **Initials avatar:** Leave `"avatarUrl": ""` and set `"avatarInitials"` to render the square initials block.
- **Canonical / RSS URL:** Set `siteUrl` locally or override at build time with `SITE_URL=https://your-domain.tld pnpm build`.

## Build & Deploy to Cloudflare

No Cloudflare Account ID, Zone ID, or custom domain routes are committed in [wrangler.jsonc](wrangler.jsonc). Configure them at deploy time via environment variables, the Cloudflare Dashboard (**Workers & Pages → Settings → Domains & Routes**), or a gitignored `wrangler.local.jsonc`:

```bash
# Authenticate once locally
pnpm exec wrangler login

# Build with your production URL and deploy
SITE_URL=https://your-domain.tld CLOUDFLARE_ACCOUNT_ID=<your-account-id> pnpm deploy
```

## Secret Scanning (Gitleaks Pre-Commit Hook)

A versioned pre-commit hook in [.githooks/pre-commit](.githooks/pre-commit) runs `gitleaks` against staged changes using [.githooks/install.sh](.githooks/install.sh) and [.gitleaks.toml](.gitleaks.toml) (including a custom rule blocking accidental Cloudflare `account_id` / `zone_id` commits).

```bash
# Enable after git init or cloning (also runs automatically on pnpm install)
.githooks/install.sh

# Scan the full working tree manually
pnpm scan:secrets
```

