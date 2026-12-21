# The Alloways

Our 2026 Christmas letter and giving page, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A single page on one continuous paper background with a few painterly colour splotches down the sides (no hard section rules — only spacing):

1. **Sticky header** — wordmark, Home, MAPS (`https://mapsglobal.org`, opens in a new tab), and the Give pill.
2. **Opening giving section** — “Would you partner with us?” with the family photo from our Canva card, the giving paragraph, and two buttons: **Give once** (the MAPS Global giving portal) and **Give monthly** (waiting on its link; shows a disabled “Soon” state until set).
3. **Partnership progress** — goal bar and stats (`$0 raised of $12,000`, `0% funded`, `$12,000 to go`, plus a milestone marker for the $6,700 tuition + housing portion).
4. **The letter** from the Alloways.
5. **Footer**.

The four boys’ portraits live on our printed Christmas card, not on the site.

## Giving & progress

- **Give once** and the header **Give** button open the MAPS Global portal in a new tab:
  `https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new`
- **Give monthly** is driven by `GIVE_MONTHLY_URL` in `src/consts.ts`. Paste the monthly link there and the button becomes active (and the note updates). While empty it renders as a disabled “Soon” button.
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
- `src/styles/global.css` — typography and layout (EB Garamond, Jost, Pinyon Script)
- `src/consts.ts` — site title and description, giving URLs (once/monthly), MAPS URL, and progress figures
- `src/components/` — `BaseHead`, `Header`, `HeaderLink`, `Footer`, `PaintBlob`
- `public/images/` — family photo taken from our Canva card
- `public/og-cover.png` — 1200×630 social preview card
- `public/fonts/` — self-hosted open-source fonts
