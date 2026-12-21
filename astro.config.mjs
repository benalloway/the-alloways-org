// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

import cloudflare from "@astrojs/cloudflare";

// Cloudflare Workers Builds injects the branch name. `staging` (and any
// non-main preview branch) gets the preview hostname; local builds default to
// production. SITE_URL overrides the site URL for a specific environment.
const productionSite = "https://thealloways.org";
const previewSite = "https://preview.thealloways.org";
const branch = process.env.WORKERS_CI_BRANCH;
const site = process.env.SITE_URL ?? (branch && branch !== "main" ? previewSite : productionSite);
const isProduction = new URL(site).hostname === "thealloways.org";

// https://astro.build/config
export default defineConfig({
	site,
	integrations: isProduction ? [sitemap()] : [],
	devToolbar: {
		enabled: false,
	},
	// Site images are plain <img> files from public/ (no astro:assets usage);
	// passthrough avoids requiring sharp to build content-collection Markdown.
	adapter: cloudflare({
		imageService: "passthrough",
		platformProxy: {
			enabled: true,
		},
	}),
});
