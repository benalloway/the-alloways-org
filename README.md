# The Alloways

Our 2026 Christmas letter and giving page, live at [thealloways.org](https://thealloways.org).

Built with [Astro](https://astro.build) and deployed to Cloudflare Workers (static assets via `@astrojs/cloudflare`). A single page: the card cover with the four boys, the letter from page two of our Canva card, and a call to give toward MAPS Global School.

## Giving

Both the header **Give** button and the closing call to action open the MAPS Global giving portal in a new tab:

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

- `src/pages/index.astro` — cover, letter, and giving sections
- `src/styles/global.css` — typography and layout (EB Garamond, Jost, Pinyon Script)
- `src/components/` — `BaseHead`, `Header`, `Footer`, `PaintBlob`
- `public/images/` — cut-out portraits and family photo taken from our Canva card
- `public/fonts/` — self-hosted open-source fonts
