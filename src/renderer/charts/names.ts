/** Space for the names beside a diagram. Short names consist of more wide letters. */
export function getNameMargin(names: string[]): number {
	const longest = Math.max(0, ...names.map((name) => name.length));
	return longest * (longest <= 3 ? 15 : 9);
}
