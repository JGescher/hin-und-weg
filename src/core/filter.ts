import { FlowItem, Theme } from './types';

export type SortOrder = 'alphabetical' | 'ascending' | 'descending';

export interface FlowFilter {
	/** Lowest and highest value to be shown. For Von and Nach only the first one counts. Null shows all values. */
	range: [number, number] | null;
	/** Shows the values outside of the range. Only for Saldi, because there the values around zero are often not of interest. */
	reversed: boolean;
	hideMissing: boolean;
}

export function filterFlows(flows: FlowItem[], theme: Theme, { range, reversed, hideMissing }: FlowFilter): FlowItem[] {
	const isInRange = (value: number) => {
		if (range === null) return true;
		if (theme !== 'Saldi') return value >= range[0];
		return reversed ? value <= range[0] || value >= range[1] : value >= range[0] && value <= range[1];
	};
	return flows.filter(({ Wert }) => (Number.isNaN(Wert) ? !hideMissing : isInRange(Wert)));
}

/** The flows are already in alphabetical order. Unknown values are on the side of the small ones. */
export function sortFlows(flows: FlowItem[], order: SortOrder): FlowItem[] {
	if (order === 'alphabetical') return flows;
	const rank = ({ Wert }: FlowItem) => (Number.isNaN(Wert) ? -Infinity : Wert);
	const compare = (a: FlowItem, b: FlowItem) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b));
	return order === 'ascending' ? flows.toSorted(compare) : flows.toSorted((a, b) => compare(b, a));
}

/** Smallest and largest known value */
export function getExtent(flows: FlowItem[]): [number, number] {
	const values = flows.map((item) => item.Wert).filter((value) => !Number.isNaN(value));
	return values.length === 0 ? [0, 0] : [Math.min(...values), Math.max(...values)];
}
