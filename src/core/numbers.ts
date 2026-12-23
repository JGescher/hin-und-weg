export function round3(value: number): number {
	return Math.round(value * 1000) / 1000;
}

/** Rounds to three decimals and hides floating point noise like 1.0004999. */
export function round3Epsilon(value: number): number {
	return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function compareText(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}

/** Integers as they are, everything else with three decimals and the decimal separator of the language. */
export function formatNumber(value: number, language: string): string {
	if (typeof value !== 'number' || Number.isInteger(value) || !Number.isFinite(value)) return String(value);
	return formatDecimalSeparator(value.toFixed(3), language);
}

export function formatDecimalSeparator(text: string, language: string): string {
	return language === 'en' ? text.replace(',', '.') : text.replace('.', ',');
}

export function median(sorted: number[]): number {
	const middle = (sorted.length - 1) / 2;
	return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
}
