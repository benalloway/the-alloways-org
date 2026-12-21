import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const text = () => z.string().trim().min(1);
const hasPlaceholders = (value: string, required: string[]) =>
	required.every((placeholder) => value.includes(placeholder));
const inlineHtml = (value: string) =>
	!value.replace(/<\/?(?:strong|em)\s*>|<br\s*\/?>/gi, "").includes("<");

const letters = defineCollection({
	loader: glob({ base: "./src/content/letters", pattern: "**/[^_]*.md" }),
	schema: z
		.object({
			title: text(),
			date: z.coerce.date(),
			author: text(),
			signoff: text(),
		})
		.strict(),
});

const site = defineCollection({
	loader: glob({ base: "./src/content", pattern: "site.json" }),
	schema: z
		.object({
			meta: z
				.object({
					homeTitle: text(),
					description: text(),
				})
				.strict(),
			accessibility: z
				.object({
					skipLink: text(),
				})
				.strict(),
			header: z
				.object({
					year: text(),
					wordmark: text(),
					home: text(),
					maps: text(),
					give: text(),
					navLabel: text(),
					homeAria: text(),
					mapsAria: text(),
					giveAria: text(),
				})
				.strict(),
			hero: z
				.object({
					title: text(),
					paragraph: text()
						.refine(inlineHtml, {
							message: "hero.paragraph allows only <strong>, <em>, and <br> tags",
						})
						.refine((value) => hasPlaceholders(value, ["{tuition}", "{goal}"]), {
							message: "hero.paragraph must include {tuition} and {goal}",
						}),
					photoAlt: text(),
					photoCaption: text(),
					scrollCue: text(),
				})
				.strict(),
			actions: z
				.object({
					giveOnce: text(),
					giveMonthly: text(),
					giveOnceAria: text(),
					giveMonthlyAria: text(),
				})
				.strict(),
			progress: z
				.object({
					eyebrow: text(),
					title: text(),
					askTemplate: text().refine((value) => hasPlaceholders(value, ["{goal}"]), {
						message: "progress.askTemplate must include {goal}",
					}),
					goalLabel: text(),
					ariaLabel: text(),
					ariaValueTemplate: text().refine(
						(value) => hasPlaceholders(value, ["{raised}", "{goal}"]),
						{
							message: "progress.ariaValueTemplate must include {raised} and {goal}",
						},
					),
					milestoneLabel: text(),
					fundedSuffix: text(),
					raisedPrefix: text(),
					toGoSuffix: text(),
				})
				.strict(),
			letter: z
				.object({
					eyebrow: text(),
					heading: text(),
					regionLabel: text(),
					roleDescription: text(),
					slideRoleDescription: text(),
					olderLabel: text(),
					newerLabel: text(),
					progressCue: text(),
					positionTemplate: text().refine(
						(value) => hasPlaceholders(value, ["{current}", "{total}"]),
						{
							message: "letter.positionTemplate must include {current} and {total}",
						},
					),
					slideLabelTemplate: text().refine(
						(value) => hasPlaceholders(value, ["{current}", "{total}", "{title}"]),
						{
							message:
								"letter.slideLabelTemplate must include {current}, {total}, and {title}",
						},
					),
				})
				.strict(),
			footer: z
				.object({
					script: text(),
					note: text(),
					copyrightName: text(),
				})
				.strict(),
		})
		.strict(),
});

export const collections = { letters, site };
