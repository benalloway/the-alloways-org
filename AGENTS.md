# The Alloways — agent instructions

`README.md` is canonical for scripts, content mechanics, analytics, newsletter,
and deploy commands. Read `docs/newsletter-architecture.md` before changing
subscribe behavior. Keep the non-obvious rules below; do not duplicate them
into shared workspace memory.

## Design

- Mobile-first at 390px; verify 320/360/390/768/1440 without horizontal
  overflow. Use the 4px/8px rhythm, 48px touch targets, and 1120px shell.
- One continuous paper background. Separate sections with spacing and type,
  never rules, borders, or alternating section backgrounds.
- Raw design values belong only in `src/styles/tokens.css`; components consume
  semantic tokens. Fonts API registration is the documented exception in
  `astro.config.mjs`. Run `npm run check` rather than bypassing token lint.
- EB Garamond handles editorial text, Jost caps handle labels/nav/actions, and
  Pinyon Script is only the footer signature. Left-align editorial blocks;
  center only the footer and closing CTA moments. No ad-hoc font sizes.
- Header: sticky translucent paper, wordmark home, “Get updates”, and an ochre
  filled “Give now” action button with restrained corners and visible focus.
- The centered footer is the favorite element: preserve all four color dots,
  ochre Pinyon Script “the Alloways”, italic serif note, tracked copyright,
  and generous whitespace. Do not copy this lockup elsewhere. The hero uses
  only the blue/ochre/teal dots inline in place of its trailing ellipsis.
- Giving CTA copy is **Give now**. Hero and Support Goal use primary ochre;
  the letter close uses tertiary ink outline. Never restore the rejected mauve
  secondary. Hide **Give monthly** until `GIVE_MONTHLY_URL` is set.
  `ProgressLink` is the button-scale, nav-underlined “See our progress” link
  with no arrow.

## Content and Astro

- No CMS. Fixed copy is in `src/content/site.json`; letters are Markdown in
  `src/content/letters/`; giving URLs/amounts are in `src/consts.ts`. Keep
  prose dollar figures synchronized and never invent giving facts or amounts.
- Follow the README's current Astro/content/image/font setup and its
  deliberately omitted features. In particular, `/give` has side effects and
  must never be prefetched. Keep fonts/images in `src/assets`, not `public/`.

## Analytics and privacy

- Keep the manual Cloudflare RUM beacon production-only. `/stats` combines
  sampled Cloudflare RUM, first-party D1 events, and aggregate EmailOctopus
  counts; never store email addresses or campaign reports in D1.
- Preserve `/give` attribution, `/api/track` validation/rate limits, GPC and
  `?ta_optout`, visitor rotation, preview/production D1 separation, and the
  no-cookies/no-IPs/no-raw-UAs boundary. `/stats` stays private, noindex, and
  no-store; the key never enters the repo. Clicks measure intent, not gifts.
- Read the README analytics section before changing event timing, source
  precedence, dashboard aggregation, retention, or subscribe behavior.

## Repository and iteration

- The repo and previews are public. Never commit secrets, unpublished drafts,
  or private/removed personal media. `main` requires a PR and forbids direct
  pushes, force-pushes, and deletions. Never rewrite public history without an
  explicit owner request.
- Work on `staging` or a feature branch. Pushing `staging` deploys the open,
  non-indexed preview and opens/updates the promotion PR. Verify checks and
  preview; agents may merge `staging → main` to deploy unless Ben says otherwise.
- Fast lane: implement, run `npm run check`, sanity-check affected viewports and
  copy, then push `staging`. Reserve full Standards + Spec review for milestones,
  end-of-session checkpoints, risky work, or explicit requests. Call out and fix
  small safe drift instead of lint-disabling it.
