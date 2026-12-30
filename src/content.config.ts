import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

const strict = <T extends z.ZodRawShape>(shape: T) => z.strictObject(shape);

const text = () => z.string().trim().min(1);
const hasPlaceholders = (value: string, required: string[]) =>
	required.every((placeholder) => value.includes(placeholder));
const inlineHtml = (value: string) =>
	!value.replace(/<\/?(?:strong|em)\s*>|<br\s*\/?>/gi, "").includes("<");

const letters = defineCollection({
	loader: glob({ base: "./src/content/letters", pattern: "**/[^_]*.md" }),
	schema: strict({
		title: text(),
		date: z.coerce.date(),
		author: text(),
		signoff: text(),
	}),
});

const site = defineCollection({
	loader: file("./src/content/site.json"),
	schema: strict({
		meta: strict({
			homeTitle: text(),
			description: text(),
		}),
		accessibility: strict({
			skipLink: text(),
		}),
		header: strict({
			year: text(),
			wordmark: text(),
			maps: text(),
			give: text(),
			navLabel: text(),
			homeAria: text(),
			mapsAria: text(),
			giveAria: text(),
		}),
		hero: strict({
			title: text(),
			paragraph: text()
				.refine(inlineHtml, {
					error: "hero.paragraph allows only <strong>, <em>, and <br> tags",
				})
				.refine((value) => hasPlaceholders(value, ["{tuition}", "{goal}"]), {
					error: "hero.paragraph must include {tuition} and {goal}",
				}),
			photoAlt: text(),
			photoCaption: text(),
			scrollCue: text(),
		}),
		actions: strict({
			giveOnce: text(),
			giveMonthly: text(),
			giveOnceAria: text(),
			giveMonthlyAria: text(),
		}),
		progress: strict({
			eyebrow: text(),
			title: text(),
			askTemplate: text().refine((value) => hasPlaceholders(value, ["{goal}"]), {
				error: "progress.askTemplate must include {goal}",
			}),
			goalLabel: text(),
			ariaLabel: text(),
			ariaValueTemplate: text().refine(
				(value) => hasPlaceholders(value, ["{raised}", "{goal}"]),
				{
					error: "progress.ariaValueTemplate must include {raised} and {goal}",
				},
			),
			milestoneLabel: text(),
			fundedSuffix: text(),
			raisedPrefix: text(),
			toGoSuffix: text(),
		}),
		letter: strict({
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
					error: "letter.positionTemplate must include {current} and {total}",
				},
			),
			slideLabelTemplate: text().refine(
				(value) => hasPlaceholders(value, ["{current}", "{total}", "{title}"]),
				{
					error:
						"letter.slideLabelTemplate must include {current}, {total}, and {title}",
				},
			),
		}),
		footer: strict({
			script: text(),
			note: text(),
			maps: text(),
			mapsAria: text(),
			copyrightName: text(),
		}),
	}),
});

export const collections = { letters, site };
