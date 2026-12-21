# The Alloways

Our 2026 Christmas letter and giving page for our $10,000 tuition and daycare goal, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A mobile-first single page on one continuous paper background with a few painterly colour splotches down the sides and spacing-only section breaks (`--section-gap`: 64px mobile / 96px desktop, with `--section-gap-loose` adding 32px before the letter; no rules or alternating backgrounds). Styling follows the MD3-informed design standard in the workspace `AGENTS.md` (4px/8px grid, 48px touch targets, restrained 8–16px corners).

1. **Sticky header** — wordmark plus plain-text Home, MAPS (`https://mapsglobal.org`, opens in a new tab), and **Give now** links; Give now carries a 2px blue underline (`--color-nav-underline`).
2. **Opening giving section** — “Will you partner with us?” with the family photo from our Canva card, a concise ask (February start at MAPS Global School; $6,700 first-semester tuition due February 19; $10,000 goal covering that plus daycare; one-time gift of any amount), and the `GiveActions` **Give now** button as the **primary** CTA (ochre fill, ink text → MAPS Global giving portal) beside a matching-typography **See our progress** underline link. **Give monthly** is hidden until its link is set.
3. **Partnership progress** — “Support Goal” (“Our $10,000 goal covers first-semester tuition and daycare costs before we begin at the end of February. Will you give toward it?”), with one progress bar:
   - **Tuition and daycare** — `$0 raised of $10,000`, `0% funded`, `$10,000 to go`, plus a milestone marker labeled “Tuition” at $6,700.
   Below the bar the same **Give now** button (`GiveActions`) appears as a **primary** CTA (ochre fill, ink text; with **Give monthly** only once its link is set), before the extra-loose gap into the letter.
4. **Letters from the Alloways** — the latest letter first in a quiet editorial carousel; older letters are one arrow/swipe away. Below the carousel/signature, a centered closing pair repeats **Give now** as the **tertiary** CTA (1px ink outline) alongside the matching-typography **See our progress** underline link (no arrow).
5. **Footer** — four colored dots, Pinyon Script “the Alloways”, italic note, tracked copyright.

The four boys’ portraits live on our printed Christmas card, not on the site.

## Giving & progress

- **Give now** (hero primary, Support Goal primary, letter-closing tertiary) and the header **Give now** link open the MAPS Global portal in a new tab:
  `https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new`
- **Give monthly** is driven by `GIVE_MONTHLY_URL` in `src/consts.ts`. Paste the monthly link there and the optional button appears alongside **Give now** in each CTA group. While empty, **Give monthly** is hidden entirely (no disabled placeholder).
- **Progress tracker** is driven by `AMOUNT_RAISED`, `FUNDRAISING_GOAL`, and `TUITION_AMOUNT` in `src/consts.ts` — update `AMOUNT_RAISED` as gifts come in. The ask subline and single bar derive their figures from these constants.
- Support goal: **$10,000** for first-semester tuition and daycare costs (tuition milestone: **$6,700**, due February 19)
- Anything given beyond the $6,700 tuition portion goes toward daycare costs.

## Editing copy & letters

All fixed wording lives in **`src/content/site.json`** (meta title/description, nav, hero, CTA labels, Support Goal labels/ask template, letter section labels/ARIA roles, footer), validated against the Zod schema in **`src/content.config.ts`**. Components are templates that read these fields; editing wording requires no component or style changes.

The hero paragraph supports only `<strong>`, `<em>`, and `<br>` inline tags and must include `{tuition}` and `{goal}` placeholders; the Support Goal ask uses `{goal}` with `{raised}`/`{goal}` in its ARIA value template. Those figures derive from the constants in `src/consts.ts`, and the schema refuses templates missing required placeholders so amounts cannot drift. Letter prose is authored Markdown; keep any dollar figures there in sync when figures change.

Each letter is a Markdown file in **`src/content/letters/`**:

```text
src/content/letters/2026-12-20-christmas-letter.md
src/content/letters/_template.md   # copy this; leading _ keeps it off the site
```

Frontmatter fields are **`title`**, **`date`**, **`author`**, and **`signoff`**; write the letter paragraphs in Markdown below. To add a letter, copy `_template.md` to a new filename (not starting with `_`), fill it in, and commit — Astro’s content collection picks it up automatically and sorts all letters newest-first for the home carousel. No collection files become pages on their own; a future `/letters` index and `/letters/[slug]` archive can be added later using the same `getLetters()` helper (`src/lib/letters.ts`), `render()`, and `getStaticPaths()`.

The social card `public/og-cover.png` is static; regenerate it if the hero headline changes.

## Design system & tokens

`src/styles/tokens.css` is the single source of truth for design values, organized in tiers:

- **Palette primitives** (`--palette-*`) — raw hex in `src/` lives only here (static `public/favicon.svg` keeps its own colors): paper `#fbfaf7`, white, ink `#131312`, soft/muted neutrals, and the four brand colours blue `#2c4a70`, ochre `#b37b2e` (hover/bright `#c08a3e`), teal `#4c7a78`, mauve `#9a7480`.
- **Semantic colour roles** (`--color-*`) — surfaces, text, border/track, hover state, focus, selection, actions, brand roles, header surface, and `--color-nav-underline` (blue; Give’s underline). Translucent roles derive from primitives with `color-mix(in srgb, ...)` so changing a primitive updates its roles. Primary action is ochre via `--color-action-primary`; focus is blue.
- **Typography** — `--font-serif` (EB Garamond), `--font-sans` (Jost), `--font-script` (Pinyon Script), weights, role sizes (`--text-*`), line-height (`--leading-*`), and tracking (`--tracking-*`).
- **Spacing/layout** — `--space-1..12` on a 4px baseline / 8px rhythm, `--gutter`, `--section-gap` (64px mobile → 96px desktop), `--section-gap-loose` (`--section-gap` + 32px, used before the letter), `--shell: 1120px`, `--touch-target: 48px`, plus component-rhythm tokens such as `--gap-hero`, `--gap-cta` (space between CTA and progress link: 16px mobile → 24px desktop), and `--flow-paragraph`.
- **Shape/motion** — `--radius-sm` 8px, `--radius-md` 12px, `--radius-lg` 16px, `--radius-full` 999px; `--duration-fast`, `--duration-slow`, `--ease-standard`.

`src/styles/global.css` imports `tokens.css` and holds `@font-face`, base/reset, global typography role classes (`.type-display`, `.type-title`, `.type-subtitle`, `.type-lead`, `.type-body`, `.eyebrow` / `.type-eyebrow`, `.type-label`), layout utilities, skip-link/focus styles, and page-level paint-blob rules. Section/component styles are component-scoped.

**Rules:** add new palette, typography, and layout-spacing values only to `tokens.css`; never hard-code colours, font sizes, or layout spacing in components. Compose the global typography roles with layout classes, override only component-specific details via tokens, and reuse `Button` / `GiveActions` for CTAs (`primary`: ochre fill with ink text; `tertiary`: 1px ink outline). Reuse `ProgressLink` for the underlined “See our progress” link (button-scale Jost caps with the nav-style 2px blue underline). Tiny graphic geometry (marker hairlines, shadows, dots) stays local. `npm run lint:tokens` mechanically enforces the colour/type/spacing/motion rules (and unknown `var(--token)` references) and runs inside both `npm run build` and `npm run check`.

## Iteration & hygiene

- **Per idea (fast lane):** implement, run `npm run check` (includes `lint:tokens`), sanity-check affected viewports and copy, and push. No full multi-agent review per tweak.
- **Milestone / checkpoint:** at natural boundaries, end of a session, or on request, run one independent Standards + Spec review over the cumulative diff since the last checkpoint; fix real findings, re-verify, and push.
- **Weekly hygiene:** a low-frequency automation audits token drift, docs/code consistency, and live health; it reports or makes only small safe cleanups, never redesigns. If drift or a guardrail failure appears, call it out rather than silently accepting it.
- `npm run lint:tokens` — design-token guardrail (raw colours/type/spacing/motion/unknown vars); exits non-zero on violations.

## Develop

```sh
npm ci
npm run dev          # http://localhost:4321
npm run lint:tokens  # token guardrail (also runs in build/check)
npm run build        # lint + static build + Cloudflare worker in dist/
npm run preview      # build + wrangler dev
npm run check        # lint + build + tsc + wrangler dry-run
```

## Deploy & preview workflow

Production deploys from **`main`** via Cloudflare Workers Builds (connected to this GitHub repo) to `https://thealloways.org`.

`staging` is the shared preview branch for work in progress. Pushes to `staging` build and deploy a preview at **`https://preview.thealloways.org`**. Contributions/letters go to `staging` (directly or through feature-branch PRs), and once ready a PR from `staging` → `main` is approved by Ben and merged to deploy production.

- **Preview build behavior** is wired in `astro.config.mjs`: `WORKERS_CI_BRANCH=staging` (or `SITE_URL=https://preview.thealloways.org`) builds with `site = https://preview.thealloways.org`, omits the sitemap, and `BaseHead.astro` + `src/pages/robots.txt.ts` emit `noindex, nofollow` and `Disallow: /`.
- **Cloudflare setup (active):** Workers Builds **Preview Builds** are enabled; `wrangler.json` includes the required `"previews": {}` block; `thealloways.org` has Worker Previews enabled so `preview.thealloways.org` routes to preview slug `preview`. The staging preview deploy command is conditional: branch `staging` runs `npx wrangler preview --name preview`, while other branches keep default branch-named previews (also under `*.thealloways.org` because previews are enabled on the apex domain). Custom-domain previews do not add `X-Robots-Tag`, so the code-level `noindex`/robots rules are what keep them out of search.
- **Preview visibility (intentionally open):** no Cloudflare Access gate — preview hosts stay out of search with `noindex, nofollow`, `robots.txt` Disallow, no sitemap, and the automatic `X-Robots-Tag: noindex` on `workers.dev` preview URLs. Custom-domain previews rely on the HTML/robots directives (they do not automatically get `X-Robots-Tag`). Do not put sensitive unpublished drafts on a guessable preview hostname.
- **GitHub setup:** the repo is public and `main` is protected — direct pushes, force-pushes, and deletions are blocked; merges require a pull request from `staging` with an approving review from the code owner **Ben** (`CODEOWNERS` `* @benalloway`). Pushing to `staging` triggers `.github/workflows/staging-pr.yml` to open/update a bot-authored `staging → main` PR so Ben can review and approve it (PRs authored directly by Ben’s account cannot be self-approved). Keep historical/unpublished assets out of the repo; don’t commit secrets.
- **Public-repo hygiene:** the repository is public. Never commit secrets, unpublished drafts, or removed personal media (and do not add them to history); keep private/unreleased material out of commits until it is ready to share.

For a manual deploy from a machine authenticated with `npx wrangler login`:

```sh
npm run deploy
```

## Structure

- `src/pages/index.astro` — page composition only: BaseHead, Header, `.page-paint` blob layers, GivingHero, SupportProgress, Letter, Footer
- `scripts/lint-tokens.mjs` — token guardrail run by `lint:tokens`, `build`, and `check`
- `src/pages/robots.txt.ts` — allow + sitemap on production; disallow on previews
- `src/content.config.ts` — Zod schemas for the `letters` and `site` content collections
- `src/content/site.json` — single validated copy source for fixed site wording
- `src/content/letters/` — one Markdown file per letter + ignored `_template.md`
- `src/lib/letters.ts` — shared newest-first `getLetters()` query for home carousel and future archive pages
- `src/lib/site-copy.ts` — validated site copy helper
- `src/lib/template.ts` — shared `{placeholder}` formatter for server components and the carousel script
- `src/styles/tokens.css` — design token source of truth: palette primitives, semantic colour roles, typography, spacing/layout, shape/motion
- `src/styles/global.css` — imports tokens; `@font-face`, base/reset, typography role classes, layout utilities, skip-link/focus, paint-blob layout
- `astro.config.mjs` — production/preview `site`, production-only sitemap, Cloudflare adapter (`imageService: "passthrough"` because the site uses plain `public/` images and does not need `sharp`)
- `src/components/BaseHead.astro` — metadata and theme-color derived from `--palette-paper`
- `src/components/Header.astro` — sticky header; plain-text Home / MAPS / Give now links; 2px blue underline on Give now
- `src/components/Footer.astro` — four colored dots, Pinyon Script ochre “the Alloways”, italic note, tracked copyright
- `src/components/PaintBlob.astro` — reusable SVG paint splotch primitive (defaults to the brand blue token)
- `src/components/Button.astro` — reusable CTA (`variant: primary | tertiary`, `href`, `external`, `disabled`, `ariaLabel`, `title`)
- `src/components/ProgressLink.astro` — underlined “See our progress” link matching CTA typography with the nav-style 2px blue underline (hover/active swaps link text to blue and underline to ink), no arrow
- `src/components/GiveActions.astro` — reusable **Give now** CTA (`GIVE_URL`) with a `variant` prop, plus optional **Give monthly** CTA when `GIVE_MONTHLY_URL` is set (hidden while empty); used by `GivingHero` (primary), `SupportProgress` (primary), and `Letter` (tertiary ink outline)
- `src/components/GivingHero.astro` — opening giving section: copy from `site.json`, family photo, primary `GiveActions` beside `ProgressLink`
- `src/components/SupportProgress.astro` — single-bar “Support Goal” tracker ($10,000 tuition + daycare, $6,700 “Tuition” marker) and closing primary `GiveActions`; labels/ask from `site.json`, figures from `src/consts.ts`
- `src/components/Letter.astro` — letters carousel: newest letter first, Markdown bodies + signoff, older/newer controls, swipe/keyboard support, mobile controls below and desktop arrows in the margins; centered closing tertiary `GiveActions` + `ProgressLink` below
- `src/consts.ts` — giving URLs (`GIVE_URL`, `GIVE_MONTHLY_URL`), MAPS URL, and progress figures (`FUNDRAISING_GOAL`, `AMOUNT_RAISED`, `TUITION_AMOUNT`)
- `wrangler.json` — Worker name/assets/config plus empty `previews` block for `wrangler preview`
- `public/images/` — family photo taken from our Canva card
- `public/og-cover.png` — 1200×630 social preview card
- `public/fonts/` — self-hosted open-source fonts
