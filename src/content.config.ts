import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const letters = defineCollection({
	loader: glob({ base: "./src/content/letters", pattern: "**/[^_]*.md" }),
	schema: z
		.object({
			title: z.string().min(1),
			date: z.coerce.date(),
			author: z.string().min(1),
			signoff: z.string().min(1),
		})
		.strict(),
});

const site = defineCollection({
	loader: glob({ base: "./src/content", pattern: "site.json" }),
	schema: z
		.object({
			meta: z
				.object({
					siteTitle: z.string().min(1),
					homeTitle: z.string().min(1),
					description: z.string().min(1),
				})
				.strict(),
			accessibility: z
				.object({
					skipLink: z.string().min(1),
				})
				.strict(),
			header: z
				.object({
					year: z.string().min(1),
					wordmark: z.string().min(1),
					home: z.string().min(1),
					maps: z.string().min(1),
					give: z.string().min(1),
					navLabel: z.string().min(1),
					homeAria: z.string().min(1),
					mapsAria: z.string().min(1),
					giveAria: z.string().min(1),
				})
				.strict(),
			hero: z
				.object({
					title: z.string().min(1),
					paragraph: z.string().min(1),
					photoAlt: z.string().min(1),
					photoCaption: z.string().min(1),
					scrollCue: z.string().min(1),
				})
				.strict(),
			actions: z
				.object({
					giveOnce: z.string().min(1),
					giveMonthly: z.string().min(1),
					giveOnceAria: z.string().min(1),
					giveMonthlyAria: z.string().min(1),
				})
				.strict(),
			progress: z
				.object({
					eyebrow: z.string().min(1),
					title: z.string().min(1),
					askTemplate: z.string().min(1),
					goalLabel: z.string().min(1),
					ariaLabel: z.string().min(1),
					ariaValueTemplate: z.string().min(1),
					milestoneLabel: z.string().min(1),
					fundedSuffix: z.string().min(1),
					raisedPrefix: z.string().min(1),
					toGoSuffix: z.string().min(1),
				})
				.strict(),
			letter: z
				.object({
					eyebrow: z.string().min(1),
					heading: z.string().min(1),
					regionLabel: z.string().min(1),
					olderLabel: z.string().min(1),
					newerLabel: z.string().min(1),
					positionTemplate: z.string().min(1),
					slideLabelTemplate: z.string().min(1),
				})
				.strict(),
			footer: z
				.object({
					script: z.string().min(1),
					note: z.string().min(1),
					copyrightName: z.string().min(1),
				})
				.strict(),
		})
		.strict(),
});

export const collections = { letters, site };
