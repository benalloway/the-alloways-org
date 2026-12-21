import { getCollection, type CollectionEntry } from "astro:content";

export type Letter = CollectionEntry<"letters">;

/** All letters, newest first, for the home carousel. */
export async function getLetters(): Promise<Letter[]> {
	const letters = await getCollection("letters");
	return letters.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
