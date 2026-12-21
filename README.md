# The Alloways

Our 2026 Christmas letter and giving page, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A mobile-first single page on one continuous paper background with a few painterly colour splotches down the sides and spacing-only section breaks (`--section-gap`: 64px mobile / 96px desktop, with `--section-gap-loose` adding 32px before the letter; no rules or alternating backgrounds). Styling follows the MD3-informed design standard in the workspace `AGENTS.md` (4px/8px grid, 48px touch targets, restrained 8–16px corners).

1. **Sticky header** — wordmark plus plain-text Home, MAPS (`https://mapsglobal.org`, opens in a new tab), and Give links; Give carries a 2px blue underline (`--color-nav-underline`).
2. **Opening giving section** — “Will you partner with us?” with the family photo from our Canva card, a concise ask (February start at MAPS Global School; $6,700 first-semester tuition due February 19; $12,000 goal covering that plus daycare and school supplies; one-time or monthly gift of any amount), and two buttons from `GiveActions`: **Give once** (ochre fill with ink text → MAPS Global giving portal) and **Give monthly** (outlined; waiting on its link, disabled until set).
3. **Partnership progress** — “Support Goal” (“Two goals: $12,000 for one-time school costs and $8,500/month for full-time vocational ministry. Will you give toward one or both?”), with two stacked progress bars:
   - **One-time school costs** — `$0 raised of $12,000`, `0% funded`, `$12,000 to go`, plus a milestone marker labeled “Tuition” at $6,700.
   - **Monthly support** — `$0 raised of $8,500/month`, `0% funded`, `$8,500/month to go`, plus a milestone marker labeled “$5,000/month” at $5,000.
   Below the bars the same **Give once** / **Give monthly** pair (`GiveActions`) appears again, before the extra-loose gap into the letter.
4. **The letter** from the Alloways.
5. **Footer** — four colored dots, Pinyon Script “the Alloways”, italic note, tracked copyright.

The four boys’ portraits live on our printed Christmas card, not on the site.

## Giving & progress

- **Give once** and the header **Give** link open the MAPS Global portal in a new tab:
  `https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new`
- **Give monthly** is driven by `GIVE_MONTHLY_URL` in `src/consts.ts`. Paste the monthly link there and the button becomes active. While empty it renders as a disabled outlined button.
- **Progress tracker** is driven by `AMOUNT_RAISED`, `FUNDRAISING_GOAL`, `TUITION_AMOUNT`, `MONTHLY_SUPPORT_RAISED`, `MONTHLY_SUPPORT_GOAL`, and `MONTHLY_MILESTONE_AMOUNT` in `src/consts.ts` — update `AMOUNT_RAISED` as one-time gifts come in and `MONTHLY_SUPPORT_RAISED` as monthly commitments come in. The ask subline and both bars derive their figures from these constants.
- One-time school-costs goal: **$12,000** (first-semester tuition milestone: **$6,700**, due February 19)
- Monthly support goal: **$8,500/month** (milestone: **$5,000/month**)
- Anything given beyond the $6,700 tuition portion goes toward daycare and school supplies.

## Design system & tokens

`src/styles/tokens.css` is the single source of truth for design values, organized in tiers:

- **Palette primitives** (`--palette-*`) — raw hex in `src/` lives only here (static `public/favicon.svg` keeps its own colors): paper `#fbfaf7`, white, ink `#131312`, soft/muted neutrals, and the four brand colours blue `#2c4a70`, ochre `#b37b2e` (hover/bright `#c08a3e`), teal `#4c7a78`, mauve `#9a7480`.
- **Semantic colour roles** (`--color-*`) — surfaces, text, border/track, hover state, focus, selection, actions, brand roles, header surface, and `--color-nav-underline` (blue; Give’s underline). Translucent roles derive from primitives with `color-mix(in srgb, ...)` so changing a primitive updates its roles. Primary action is ochre via `--color-action-primary`; focus is blue.
- **Typography** — `--font-serif` (EB Garamond), `--font-sans` (Jost), `--font-script` (Pinyon Script), weights, role sizes (`--text-*`), line-height (`--leading-*`), and tracking (`--tracking-*`).
- **Spacing/layout** — `--space-1..12` on a 4px baseline / 8px rhythm, `--gutter`, `--section-gap` (64px mobile → 96px desktop), `--section-gap-loose` (`--section-gap` + 32px, used before the letter), `--shell: 1120px`, `--touch-target: 48px`, plus component-rhythm tokens such as `--gap-hero` and `--flow-paragraph`.
- **Shape/motion** — `--radius-sm` 8px, `--radius-md` 12px, `--radius-lg` 16px, `--radius-full` 999px; `--duration-fast`, `--duration-slow`, `--duration-ambient`, `--ease-standard`, `--ease-ambient`.

`src/styles/global.css` imports `tokens.css` and holds `@font-face`, base/reset, global typography role classes (`.type-display`, `.type-title`, `.type-subtitle`, `.type-lead`, `.type-body`, `.eyebrow` / `.type-eyebrow`, `.type-label`), layout utilities, skip-link/focus styles, and page-level paint-blob rules. Section/component styles are component-scoped.

**Rules:** add new palette, typography, and layout-spacing values only to `tokens.css`; never hard-code colours, font sizes, or layout spacing in components. Compose the global typography roles with layout classes, override only component-specific details via tokens, and reuse `Button` / `GiveActions` for CTAs. Tiny graphic geometry (marker hairlines, shadows, dots) stays local. `npm run lint:tokens` mechanically enforces the colour/type/spacing/motion rules (and unknown `var(--token)` references) and runs inside both `npm run build` and `npm run check`.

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

## Deploy

Production deploys from `main` via Cloudflare Workers Builds (connected to this GitHub repo). For a manual deploy from a machine authenticated with `npx wrangler login`:

```sh
npm run deploy
```

## Structure

- `src/pages/index.astro` — page composition only: BaseHead, Header, `.page-paint` blob layers, GivingHero, SupportProgress, Letter, Footer
- `scripts/lint-tokens.mjs` — token guardrail run by `lint:tokens`, `build`, and `check`
- `src/styles/tokens.css` — design token source of truth: palette primitives, semantic colour roles, typography, spacing/layout, shape/motion
- `src/styles/global.css` — imports tokens; `@font-face`, base/reset, typography role classes, layout utilities, skip-link/focus, paint-blob layout
- `src/components/BaseHead.astro` — metadata and theme-color derived from `--palette-paper`
- `src/components/Header.astro` — sticky header; plain-text Home / MAPS / Give links; 2px blue underline on Give
- `src/components/Footer.astro` — four colored dots, Pinyon Script ochre “the Alloways”, italic note, tracked copyright
- `src/components/PaintBlob.astro` — reusable SVG paint splotch primitive (defaults to the brand blue token)
- `src/components/Button.astro` — reusable CTA (`variant: primary | secondary`, `href`, `external`, `disabled`, `ariaLabel`, `title`)
- `src/components/GiveActions.astro` — reusable Give once / Give monthly CTA pair (`GIVE_URL`, `GIVE_MONTHLY_URL`; disabled monthly fallback), shared by the opening section and below the Support Goal bars
- `src/components/GivingHero.astro` — opening giving section: copy, family photo, `GiveActions`, scroll link
- `src/components/SupportProgress.astro` — two-bar “Support Goal” progress tracker and closing `GiveActions`; ask subline and calculations derive from the one-time and monthly figures in `src/consts.ts`
- `src/components/Letter.astro` — the Alloways 2026 Christmas letter and signoff
- `src/consts.ts` — site metadata, giving URLs (`GIVE_URL`, `GIVE_MONTHLY_URL`), MAPS URL, and progress figures
- `public/images/` — family photo taken from our Canva card
- `public/og-cover.png` — 1200×630 social preview card
- `public/fonts/` — self-hosted open-source fonts
