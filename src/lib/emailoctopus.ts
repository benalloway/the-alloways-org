export interface EmailOctopusConfig {
	apiKey: string;
	listId: string;
}

export interface EmailOctopusListCounts {
	subscribed: number;
	pending: number;
	unsubscribed: number;
	doubleOptIn: boolean;
}

export function logErrorName(label: string, error: unknown): void {
	console.error(label, error instanceof Error ? error.name : "error");
}

export function resolveEmailOctopusConfig(
	runtimeEnv: unknown,
	listId: string,
): EmailOctopusConfig | null {
	const apiKey = (runtimeEnv as { EMAILOCTOPUS_API_KEY?: string } | undefined)
		?.EMAILOCTOPUS_API_KEY?.trim();
	const trimmedListId = listId.trim();
	if (!apiKey || !trimmedListId) return null;
	return { apiKey, listId: trimmedListId };
}

/**
 * Add a validated email to the list with `status: "pending"` so the list's
 * double opt-in confirmation email is dispatched. Never log or store `email`.
 */
export async function subscribeEmailOctopusContact(
	config: EmailOctopusConfig,
	email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
	try {
		const response = await fetch(
			`https://api.emailoctopus.com/lists/${encodeURIComponent(config.listId)}/contacts`,
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${config.apiKey}`,
					"Content-Type": "application/json",
					Accept: "application/json",
				},
				body: JSON.stringify({
					email_address: email,
					status: "pending",
				}),
				signal: AbortSignal.timeout(8000),
			},
		);

		if (response.ok || response.status === 409) {
			return { ok: true };
		}
		if (response.status === 429) {
			return { ok: false, error: "rate_limited" };
		}
		console.error("EmailOctopus subscribe failed", response.status);
		return { ok: false, error: "provider_error" };
	} catch (error) {
		console.error("EmailOctopus subscribe failed", error instanceof Error ? error.name : "error");
		return { ok: false, error: "provider_error" };
	}
}

/** Fetch aggregate list counts only; no contact addresses are returned. */
export async function getEmailOctopusListCounts(
	config: EmailOctopusConfig,
): Promise<EmailOctopusListCounts | null> {
	try {
		const response = await fetch(
			`https://api.emailoctopus.com/lists/${encodeURIComponent(config.listId)}`,
			{
				headers: {
					Authorization: `Bearer ${config.apiKey}`,
					Accept: "application/json",
				},
				signal: AbortSignal.timeout(4000),
			},
		);
		if (!response.ok) {
			console.error("EmailOctopus list counts failed", response.status);
			return null;
		}
		const data = (await response.json()) as {
			double_opt_in?: boolean;
			counts?: Array<{ subscribed?: number; pending?: number; unsubscribed?: number }>;
		};
		const counts = data.counts?.[0] ?? {};
		return {
			subscribed: Number(counts.subscribed ?? 0),
			pending: Number(counts.pending ?? 0),
			unsubscribed: Number(counts.unsubscribed ?? 0),
			doubleOptIn: Boolean(data.double_opt_in),
		};
	} catch (error) {
		logErrorName("EmailOctopus list counts failed", error);
		return null;
	}
}
