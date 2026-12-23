/**
	Class boundaries for a series of numbers. Every method returns classes + 1 boundaries, the first one is the
	minimum and the last one the maximum. If there are too few different values, some boundaries can be NaN or equal.
 */
export type BreakMethod = 'equidistant' | 'stddeviation' | 'arithmetic_progression' | 'geometric_progression' | 'quantile' | 'jenks';

export function calculateBreaks(method: BreakMethod, values: number[], classes: number): number[] {
	const sorted = [...values].sort((a, b) => a - b);
	switch (method) {
		case 'stddeviation': return standardDeviation(values, classes);
		case 'arithmetic_progression': return arithmeticProgression(sorted, classes);
		case 'geometric_progression': return geometricProgression(sorted, classes);
		case 'quantile': return quantile(sorted, classes);
		case 'jenks': return jenks(sorted, classes);
		default: return equalIntervals(sorted, classes);
	}
}

const last = (values: number[]) => values[values.length - 1];

function equalIntervals(sorted: number[], classes: number): number[] {
	const interval = (last(sorted) - sorted[0]) / classes;
	const breaks = [sorted[0]];
	for (let i = 1; i < classes; i++) breaks.push(breaks[i - 1] + interval);
	return [...breaks, last(sorted)];
}

/** Every class is wider than the one before: by one, two, three ... times the first interval. */
function arithmeticProgression(sorted: number[], classes: number): number[] {
	const interval = (last(sorted) - sorted[0]) / ((classes * (classes + 1)) / 2);
	const breaks = [sorted[0]];
	for (let i = 1; i <= classes; i++) breaks.push(breaks[i - 1] + i * interval);
	return breaks;
}

/** Equal intervals on a logarithmic scale; not possible with negative values. */
function geometricProgression(sorted: number[], classes: number): number[] {
	if (sorted[0] <= 0) return equalIntervals(sorted, classes);
	const logarithms = [Math.log(sorted[0]) / Math.LN10];
	const interval = (Math.log(last(sorted)) / Math.LN10 - logarithms[0]) / classes;
	for (let i = 1; i < classes; i++) logarithms.push(logarithms[i - 1] + interval);
	return [...logarithms.map((x) => Math.pow(10, x)), last(sorted)];
}

/** Every class contains about the same number of values. */
function quantile(sorted: number[], classes: number): number[] {
	const step = sorted.length / classes;
	const breaks = [sorted[0]];
	for (let i = 1; i < classes; i++) breaks.push(sorted[Math.round(i * step + 0.49) - 1]);
	if (breaks[sorted.length - 1] !== last(sorted)) breaks.push(last(sorted));
	return breaks;
}

/** Classes of the width of one standard deviation, arranged around the mean. */
function standardDeviation(values: number[], classes: number): number[] {
	const round2 = (value: number) => Math.round(value * 100) / 100;
	const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
	const variance = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length;
	const deviation = round2(Math.sqrt(round2(variance)));
	const lower = classes % 2 === 0 ? [mean] : [mean - deviation / 2];
	const upper = classes % 2 === 0 ? [mean + deviation] : [mean + deviation / 2];
	while (lower.length + upper.length <= classes) {
		lower.push(last(lower) - deviation);
		if (lower.length + upper.length <= classes) upper.push(last(upper) + deviation);
	}
	return [...lower.reverse(), ...upper];
}

/** Natural breaks after Jenks: minimizes the variance inside of the classes. Falls back to equal intervals if there are too few values. */
function jenks(sorted: number[], classes: number): number[] {
	const count = sorted.length;
	const table = (fill: number) => Array.from({ length: count + 1 }, () => new Array<number>(classes + 1).fill(fill));
	const lowerLimits = table(0);
	const variances = table(Infinity);
	for (let k = 1; k <= classes; k++) {
		lowerLimits[1][k] = 1;
		variances[1][k] = 0;
	}
	for (let end = 2; end <= count; end++) {
		let sum = 0;
		let squares = 0;
		let variance = 0;
		for (let size = 1; size <= end; size++) {
			const start = end - size + 1;
			const value = sorted[start - 1];
			sum += value;
			squares += value * value;
			variance = squares - (sum * sum) / size;
			if (start === 1) continue;
			for (let k = 2; k <= classes; k++) {
				const candidate = variance + variances[start - 1][k - 1];
				if (variances[end][k] >= candidate) {
					lowerLimits[end][k] = start;
					variances[end][k] = candidate;
				}
			}
		}
		lowerLimits[end][1] = 1;
		variances[end][1] = variance;
	}
	const breaks: number[] = [sorted[0]];
	breaks[classes] = last(sorted);
	let position = count - 1;
	for (let k = classes; k > 1; k--) {
		if (position < 0) return equalIntervals(sorted, classes);
		const lowerLimit = lowerLimits[position][k];
		breaks[k - 1] = sorted[lowerLimit - 2] ?? Number.NaN;
		position = lowerLimit - 1;
	}
	return breaks;
}
