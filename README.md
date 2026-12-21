# The Alloways

Our 2026 Christmas letter and giving page, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A mobile-first single page on one continuous paper background with a few painterly colour splotches down the sides and spacing-only section breaks (`--section-gap`: 64px mobile / 96px desktop; no rules or alternating backgrounds). Styling follows the MD3-informed design standard in the workspace `AGENTS.md` (4px/8px grid, 48px touch targets, restrained 8–16px corners).

1. **Sticky header** — wordmark plus plain-text Home, MAPS (`https://mapsglobal.org`, opens in a new tab), and Give links; Give carries a 2px ochre underline.
2. **Opening giving section** — “Will you partner with us?” with the family photo from our Canva card, a concise ask (February start at MAPS Global School; $6,700 first-semester tuition + housing due February 19; $12,000 goal covering that plus daycare and school supplies; one-time or monthly gift of any amount), and two buttons: **Give once** (ochre fill with ink text → MAPS Global giving portal) and **Give monthly** (outlined; waiting on its link, disabled until set).
3. **Partnership progress** — “School Support Goal” (“Our first step toward full-time, long-term ministry—and the monthly support that makes it possible.”), goal bar and stats (`$0 raised of $12,000`, `0% funded`, `$12,000 to go`, plus a milestone marker labeled “Tuition” at the $6,700 portion).
4. **The letter** from the Alloways.
5. **Footer** — four colored dots, Pinyon Script “the Alloways”, italic note, tracked copyright.

The four boys’ portraits live on our printed Christmas card, not on the site.

## Giving & progress

- **Give once** and the header **Give** link open the MAPS Global portal in a new tab:
  `https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new`
- **Give monthly** is driven by `GIVE_MONTHLY_URL` in `src/consts.ts`. Paste the monthly link there and the button becomes active. While empty it renders as a disabled outlined button.
- **Progress tracker** is driven by `AMOUNT_RAISED`, `FUNDRAISING_GOAL`, and `TUITION_AND_HOUSING` in `src/consts.ts` — update `AMOUNT_RAISED` as gifts come in.
- First semester tuition + housing: **$6,700** (due February 19)
- Overall fundraising goal: **$12,000**
- Anything given beyond the $6,700 tuition portion goes toward daycare and school supplies.

## Develop

```sh
npm ci
npm run dev        # http://localhost:4321
npm run build      # static build + Cloudflare worker in dist/
npm run preview    # build + wrangler dev
npm run check      # build + tsc + wrangler dry-run
```

## Deploy

Production deploys from `main` via Cloudflare Workers Builds (connected to this GitHub repo). For a manual deploy from a machine authenticated with `npx wrangler login`:

```sh
npm run deploy
```

## Structure

- `src/pages/index.astro` — opening giving section, progress tracker, and the letter
- `src/styles/global.css` — typography, spacing/shape tokens, and layout (EB Garamond, Jost, Pinyon Script)
- `src/consts.ts` — site title and description, giving URLs (once/monthly), MAPS URL, and progress figures
- `src/components/` — `BaseHead`, `Header`, `Footer`, `PaintBlob`
- `public/images/` — family photo taken from our Canva card
- `public/og-cover.png` — 1200×630 social preview card
- `public/fonts/` — self-hosted open-source fonts
