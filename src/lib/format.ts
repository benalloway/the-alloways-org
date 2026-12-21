const usd = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0,
});

/** Format a dollar amount with no cents, e.g. 6700 -> "$6,700". */
export function formatUsd(amount: number): string {
	return usd.format(amount);
}
