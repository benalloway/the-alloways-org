import { getEntry } from "astro:content";

/** Validated copy from src/content/site.json. */
export async function getSiteCopy() {
	const entry = await getEntry("site", "site");
	if (!entry) throw new Error("Missing site copy entry in src/content/site.json");
	return entry.data;
}
