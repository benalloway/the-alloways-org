# The Alloways

Our 2026 Christmas letter and giving page, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A single page: it opens on the giving invitation (“Would you partner with us?”) on a paper-white background with painterly colour splotches, followed by the letter from page two of our Canva card, then the footer. The four boys’ portraits live on our printed Christmas card, not on the site.

## Giving

Both the header **Give** button and the opening call to action open the MAPS Global giving portal in a new tab:

`https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new`

The link is defined once in `src/consts.ts` (`GIVE_URL`).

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

- `src/pages/index.astro` — opening giving section and the letter
- `src/styles/global.css` — typography and layout (EB Garamond, Jost, Pinyon Script)
- `src/components/` — `BaseHead`, `Header`, `HeaderLink`, `Footer`, `PaintBlob`
- `public/images/` — family photo taken from our Canva card
- `public/og-cover.png` — 1200×630 social preview card
- `public/fonts/` — self-hosted open-source fonts
