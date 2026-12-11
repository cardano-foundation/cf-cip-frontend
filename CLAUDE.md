# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Frontend for [cips.cardano.org](https://cips.cardano.org) — displays Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs). Markdown content is fetched from the [cardano-foundation/CIPs](https://github.com/cardano-foundation/CIPs) GitHub repo at build time and statically generated.

## Commands

```bash
npm run dev              # Dev server with Turbopack
npm run build            # Full build: fetch GitHub data + Next.js build (requires GITHUB_TOKEN)
npm run build-no-fetch   # Build without re-fetching GitHub data (uses existing content/)
npm run lint             # BROKEN: runs `next lint`, which Next 16 removed
```

ESLint cannot run right now. The legacy `.eslintrc.json` is ignored by ESLint 10, which reads only flat config, and typescript-eslint does not yet support TypeScript 7. Fixing it means adding `eslint.config.mjs` (flat config with eslint-config-next) and either a typescript-eslint release that supports TS 7 or a TS 6 install beside it; then change the script to `"lint": "eslint ."` and delete `.eslintrc.json` in the same change. The owner decides. Until then, type-check with `npx tsc --noEmit -p .`.

No test runner is configured.

## Environment

`GITHUB_TOKEN` — GitHub Personal Access Token, required for `npm run build` (the fetch scripts). See `.env.example`.

`CRON_SECRET`, `REBUILD_DEPLOY_HOOK_URL` — production only, set in Vercel. A Vercel cron (`vercel.json`) calls `app/api/rebuild` every 12 hours, which calls the "Scheduled rebuild (12h cron)" deploy hook, so open pull requests on `/proposals` stay fresh between pushes to CIPs `master` (those trigger a build through the separate "CIPs" deploy hook).

## Architecture

**Framework:** Next.js 16 (App Router) + React 19 + TypeScript, deployed on Vercel (`.vercel/project.json`; the production `GITHUB_TOKEN` lives in the Vercel env). `netlify.toml` is legacy and only holds old redirect rules.

**Content pipeline:**
1. Build scripts in `scripts/` fetch CIP/CPS markdown + metadata from GitHub API into `content/` and `data/`
2. `content-collections.ts` defines 4 collections (`cip`, `cipAnnex`, `cps`, `cpsAnnex`) with Zod schemas and a remark/rehype processing pipeline (GFM, math/KaTeX, Mermaid diagrams, syntax highlighting via shiki, autolink headings)
3. Collections are imported as `allCips`, `allCps`, etc. from `content-collections` and used in pages for static generation via `generateStaticParams()`

**Routing:**
- `/cip/[slug]` — CIP detail page (e.g., `/cip/CIP-0001`)
- `/cps/[slug]` — CPS detail page
- `/contributors` — GitHub contributors
- `/` — About/homepage
- Legacy rewrite: `/cips/cip:code` → `/cip/CIP-:code`

**State management:** React Context only — `SidebarStateProvider` (search + CIP/CPS toggle), `CommandPaletteProvider`, `ThemeProvider` (next-themes, `attribute="data-theme"`: writes `data-theme="light|dark"` on `<html>`, defaults to the OS preference).

**UI stack:** shadcn/ui components in `components/ui/` restyled to the cardano.org design system, Radix UI primitives, Tailwind CSS 4 (CSS-only config in `app/globals.css`, no `tailwind.config.js`), Chivo + Chivo Mono via `next/font/google` (`app/layout.tsx`), lucide-react icons.

**Raw HTML is sanitized.** `compileMarkdown` runs with `allowDangerousHtml` (rehype-raw), so `rehype-sanitize` is the first rehype plugin, with GitHub's rules plus the markup our remark plugins emit (`lib/sanitize-schema.ts`). No scripts, event handlers, `javascript:` URLs or inline styles reach the page. A remark plugin that emits new classes or attributes must add them to that schema, or they are stripped. Ids and names in author HTML get the `user-content-` prefix (`lib/user-content.ts`), and `lib/rehype-user-content-ids.ts` rewrites same-page links to match. `components/markdown.tsx` resolves `#anchor` links that come from other pages.

**Custom remark/rehype plugins** in `lib/`:
- `remark-remove-toc.ts` — strips auto-generated TOC from markdown
- `remark-relative-links.ts` — converts absolute GitHub links to relative site links
- `remark-strip-comments.ts` — removes HTML comments from the page; `stripMarkdownComments()` does the same for the `content` field (search index, page descriptions)
- `rehype-relative-images.ts` — resolves image paths for CIP/CPS content
- `rehype-unique-ids.ts` — ensures unique heading IDs across the page
- `rehype-wrap-tables.ts` — wraps every content table in `div.table-wrap` (scroll container with border and radius)
- `rehype-box-drawing.ts` — marks `<pre>` blocks that contain box-drawing characters (`data-box-drawing`), which get a system monospace stack in `content.css` so the diagrams line up
- `normalize-math.ts` — turns a standalone `$$…$$` line into a display-math block
- Mermaid code blocks become `div.mermaid[data-src]` (inline plugin in `content-collections.ts`); `components/markdown.tsx` renders them client-side with token colours and re-renders on theme change

## Key Conventions

- **Design tokens (cardano.org design system).** `app/styles/tokens.css` is a verbatim port of the cardano.org token block (`--site-*` semantic tokens, `--ifm-*` ramps; Light in `:root`, Dark in `html[data-theme="dark"]`, Mobile type at `max-width: 996px`). It is the only file allowed to contain hex colours (exceptions, because none of them can read CSS variables: `viewport.themeColor` in `app/layout.tsx`, the share card in `app/opengraph-image.tsx`, and the Shiki token-contrast remap in `content-collections.ts`). Use semantic tokens, never raw hex or Tailwind palette hues; the default palette is disabled (`--color-*: initial` in `globals.css`), so `blue-500`, `white`, `black` etc. generate nothing. There are no decorative colours.
- **Tailwind bridge.** `app/globals.css` maps the tokens to utilities in `@theme inline`: shadcn names (`bg-background`, `text-foreground`, `text-muted-foreground`, `bg-card`, `border-border`, ...) plus DS names (`bg-page`, `bg-raised`, `bg-inverse`, `bg-brand`, `text-accent-text`, `bg-tint-weak|strong`, `bg-status-*`). Type roles are `text-display|h1..h5|eyebrow|body|body-sm|body-xs`; radii `rounded-sm|md|lg|xl|full` (6/8/12/16/pill); `lg:` starts at 997px (`max-lg:` = the ≤996px Mobile type range). Dark variant: `dark:` keys on `[data-theme=dark]`. Focus is a global `:focus-visible` outline, not shadcn rings.
- **Shared primitives:** `components/ui/button.tsx` (DS pill buttons), `components/ui/tag.tsx` (`filled|outline|ghost|muted`), `components/status-pill.tsx`, `components/ui/input.tsx`, `components/ui/tooltip.tsx`. Long-form markdown styles live in `app/styles/content.css` (`.typography`).
- **Status.** `lib/status.ts` is the source of truth: `statusTone(status)` returns `'info' | 'success' | 'warning' | 'neutral'` (Proposed → info, Active/Solved → success, Open → warning, Inactive/unknown → neutral). Render statuses with `<StatusPill status={...} />`; colour sits on the dot only, never on the label text. `statusInfo()` / `statusParts()` give the tooltip text and reason links.
- **Share image.** `app/opengraph-image.tsx` (re-exported by `app/twitter-image.tsx`) renders the 1200×630 card at build time with `next/og`, using the static `assets/fonts/Chivo-Light.ttf` (satori cannot read WOFF2 or variable fonts). `lib/doc-metadata.ts` points page metadata at `/opengraph-image` and `/twitter-image`.
- **Page frame.** Every page pads its top by `--island-clearance` (the fixed floating island, `app/globals.css`) plus `--site-space-md`, and uses an outer `flex justify-center` + inner `max-w-7xl px-4 sm:px-6 lg:px-12` box so titles share one left edge.
- `cn()` from `lib/utils.ts` (clsx + tailwind-merge, extended so the custom `text-<role>` sizes are not mistaken for colours)
- Server Components by default; `'use client'` only for interactive components (sidebar, command palette, TOC, theme toggle)
- CIP frontmatter fields use PascalCase (e.g., `Title`, `Status`, `Authors`, `CIP`)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
