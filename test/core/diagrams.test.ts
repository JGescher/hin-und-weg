import { describe, expect, test } from 'vitest';
import { calculateSummary } from '../../src/core/analysis';
import Classification from '../../src/core/Classification';
import type { Algorithm } from '../../src/core/Classification';
import { filterFlows, getExtent, sortFlows } from '../../src/core/filter';
import { countPerClass } from '../../src/core/histogram';
import type { FlowItem } from '../../src/core/types';

const toFlows = (values: number[]): FlowItem[] => values.map((Wert, index) => ({ Von: `Area ${index}`, Nach: 'Here', Wert }));
const getValues = (flows: FlowItem[]) => flows.map((item) => item.Wert);
const flows = toFlows([5, Number.NaN, -3, 0, 12, -8, 5]);

describe('filter', () => {
	const all = { range: null, reversed: false, hideMissing: false };

	test('shows everything without a range', () => {
		expect(filterFlows(flows, 'Saldi', all)).toEqual(flows);
	});
	test('only the lower limit counts for Von and Nach', () => {
		expect(getValues(filterFlows(flows, 'Von', { ...all, range: [5, 6] }))).toEqual([5, Number.NaN, 12, 5]);
	});
	test('both limits count for Saldi', () => {
		expect(getValues(filterFlows(flows, 'Saldi', { ...all, range: [-3, 5], hideMissing: true }))).toEqual([5, -3, 0, 5]);
		expect(getValues(filterFlows(flows, 'Saldi', { range: [-3, 5], reversed: true, hideMissing: true }))).toEqual([5, -3, 12, -8, 5]);
	});
	test('extent ignores unknown values', () => {
		expect(getExtent(flows)).toEqual([-8, 12]);
		expect(getExtent([])).toEqual([0, 0]);
	});
});

test('sorts unknown values to the small ones', () => {
	expect(getValues(sortFlows(flows, 'ascending'))).toEqual([Number.NaN, -8, -3, 0, 5, 5, 12]);
	expect(getValues(sortFlows(flows, 'descending'))).toEqual([12, 5, 5, 0, -3, -8, Number.NaN]);
	expect(sortFlows(flows, 'alphabetical')).toEqual(flows);
});

test('summary', () => {
	const summary = calculateSummary(toFlows([1, 1, 4, Number.NaN, -2]), 'Saldi');
	expect(summary).toMatchObject({ mean: 1, median: 1, mode: 1, variance: 4.5 });
	expect(summary.largestInflow?.Wert).toBe(4);
	expect(summary.largestOutflow?.Wert).toBe(-2);
	expect(calculateSummary(toFlows([3, 7]), 'Von')).toMatchObject({ largestInflow: null, largestOutflow: { Wert: 7 } });
});

function classify(values: number[], classes: number, algorithm: Algorithm, custom: number[] = []) {
	const colors = Array.from({ length: classes }, (_, index) => `#00000${index}`);
	return new Classification(values, {
		algorithm, isRate: false, positiveColors: colors, negativeColors: colors, stddevColors: Array(7).fill('#ffffff'), neutralColor: '#f7f7f7', missingColor: '#7f7f7f',
		customPositive: custom, customNegative: custom.map((value) => -value),
	});
}

describe('histogram', () => {
	test.each(['equidistant', 'quantile', 'jenks', 'arithmetic_progression', 'geometric_progression'] as const)('%s counts every value once', (algorithm) => {
		const values = Array.from({ length: 60 }, (_, index) => (index - 25) * 7);
		const bins = countPerClass(classify(values, 5, algorithm), 'Saldi');
		expect(bins).toHaveLength(10);
		expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(59);
	});
	test('colours are the same as in the legend', () => {
		const classification = classify([-90, -50, -10, 10, 50, 90], 3, 'equidistant');
		const bins = countPerClass(classification, 'Saldi');
		expect(bins.map((bin) => bin.color)).toEqual([-90, -50, -10, 10, 50, 90].map((value) => classification.getColor(value)));
	});
	test('only positive classes for Von', () => {
		expect(countPerClass(classify([10, 20, 30, 40], 2, 'equidistant'), 'Von')).toMatchObject([{ bounds: [10, 25], count: 2 }, { bounds: [25, 40], count: 2 }]);
	});
});

test('nine classes of the user do not crash', () => {
	const classification = classify([1, 50, 500], 9, 'custom', [1, 2, 3, 4, 5, 6, 7, 8, 9]);
	expect(classification.getColor(500)).toBe('#000008');
	expect(classification.positiveScale).toHaveLength(10);
});
