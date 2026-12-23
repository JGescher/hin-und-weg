import Classification from './Classification';
import { Theme } from './types';

export interface Bin {
	bounds: [number, number];
	color: string;
	count: number;
}

/** Counts the values per class, for Saldi from the most negative to the most positive class. Zero does not belong to any class. */
export function countPerClass(classification: Classification, theme: Theme): Bin[] {
	const { positiveValues, negativeValues, positiveLabels, negativeLabels, options } = classification;
	const positive = createBins(positiveLabels, options.positiveColors);
	for (const value of positiveValues) {
		const bin = positive.find(({ bounds: [lower, upper] }, index) => (value > lower || (index === 0 && value === lower)) && value <= upper);
		if (bin) bin.count++;
	}
	if (theme !== 'Saldi') return positive;
	const negative = createBins(negativeLabels, options.negativeColors.toReversed());
	for (const value of negativeValues) {
		const bin = negative.find(({ bounds: [lower, upper] }, index) => value >= lower && (value < upper || (index === negative.length - 1 && value === upper)));
		if (bin) bin.count++;
	}
	return [...negative, ...positive];
}

function createBins(labels: number[], colors: string[]): Bin[] {
	return labels.slice(1).map((upper, index) => ({ bounds: [labels[index], upper], color: colors[index], count: 0 }));
}
