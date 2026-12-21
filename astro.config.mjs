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
const site =
	process.env.SITE_URL ?? (branch && branch !== "main" ? previewSite : productionSite);
const isProduction = site === productionSite;

// https://astro.build/config
export default defineConfig({
	site,
	integrations: isProduction ? [sitemap()] : [],
	devToolbar: {
		enabled: false,
	},
	adapter: cloudflare({
		imageService: "passthrough",
		platformProxy: {
			enabled: true,
		},
	}),
});
