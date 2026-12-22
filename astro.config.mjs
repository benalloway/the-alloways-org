// @ts-check
import { defineConfig, fontProviders } from "astro/config";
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
	session: false,
	fonts: [
		{
			provider: fontProviders.local(),
			name: "EB Garamond",
			cssVariable: "--font-eb-garamond",
			fallbacks: ["Iowan Old Style", "Palatino Linotype", "Georgia", "serif"],
			options: {
				variants: [
					{
						src: ["./src/assets/fonts/eb-garamond-roman.woff2"],
						weight: "400 800",
						style: "normal",
					},
					{
						src: ["./src/assets/fonts/eb-garamond-italic.woff2"],
						weight: "400 800",
						style: "italic",
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: "Jost",
			cssVariable: "--font-jost",
			fallbacks: ["Avenir Next", "Helvetica Neue", "Arial", "sans-serif"],
			options: {
				variants: [
					{
						src: ["./src/assets/fonts/jost.woff2"],
						weight: "300 600",
						style: "normal",
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: "Pinyon Script",
			cssVariable: "--font-pinyon-script",
			fallbacks: ["Snell Roundhand", "Apple Chancery", "cursive"],
			options: {
				variants: [
					{
						src: ["./src/assets/fonts/pinyon-script.woff2"],
						weight: 400,
						style: "normal",
					},
				],
			},
		},
	],
	integrations: isProduction
		? [
				sitemap({
					filter: (page) => {
						const { pathname } = new URL(page);
						const path = pathname.replace(/\/+$/, "") || "/";
						return (
							path !== "/stats" &&
							path !== "/give" &&
							path !== "/api" &&
							!path.startsWith("/api/")
						);
					},
				}),
			]
		: [],
	devToolbar: {
		enabled: false,
	},
	// Only the prerendered home page uses images, so build-time Sharp
	// optimization with passthrough at runtime avoids an Images binding.
	adapter: cloudflare({
		imageService: "compile",
	}),
	vite: {
		build: {
			// Keep vendor prefixes (e.g. -webkit-backdrop-filter) that older
			// mobile Safari needs after Vite 8 switched production CSS minification
			// to Lightning CSS.
			cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
		},
	},
});
