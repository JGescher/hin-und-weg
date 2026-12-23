import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import * as analysis from '../../src/core/analysis';
import Classification, { recommendClassCount } from '../../src/core/Classification';
import type { Algorithm } from '../../src/core/Classification';
import MigrationData from '../../src/core/MigrationData';
import type { IndexReference, Processing, Selection, Theme } from '../../src/core/types';

/*
	The files contain the results of hin&weg 2.1.0 before the SQL database was replaced:
	six invented areas with missing values, zeros and an area without inhabitants, and the federal states of Germany.
	Not a number and undefined are stored as strings.
*/
type Value = number | string | null;

interface ReferenceCase {
	location: string;
	processing: Processing;
	theme: Theme;
	inside: boolean;
	years: string[];
	values: [string, Value][];
	timeline?: Value[][];
	statistics?: Value[][];
	index_year: Value[][];
	index_location: Value[][];
	/** A string if the old version crashed */
	classes?: Partial<Record<Algorithm, ClassReference | string>>;
}

interface ClassReference {
	p: number[] | null;
	n: number[] | null;
	pl: number[] | null;
	nl: number[] | null;
	sd: number[] | null;
	sp: number;
	sn: number;
	colors: string[];
	arrows: string;
}

interface Reference {
	names: string[];
	sets: [year: string, names: string[], values: Value[][]][];
	pop: [area: string, year: string, inhabitants: Value][];
	cases: ReferenceCase[];
}

const POSITIVE_COLORS = ['#fee5d9', '#fcae91', '#fb6a4a', '#cb181d'];
const NEGATIVE_COLORS = ['#deebf7', '#9ecae1', '#3182bd'];
const STDDEV_COLORS = ['#4d9221', '#a1d76a', '#e6f5d0', '#f7f7f7', '#fde0ef', '#e9a3c9', '#c51b7d'];
const MISSING_COLOR = '#7f7f7f';

const toNumber = (value: Value) => (typeof value === 'number' ? value : Number.NaN);

/** Numbers are rounded, because the order of additions is not the same. */
function normalize(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(normalize);
	if (value === undefined || value === 'undefined' || value === 'NaN' || Number.isNaN(value)) return 'unknown';
	if (typeof value === 'number') return Number(value.toPrecision(10)) || 0;
	return value;
}

describe.each(['reference-synthetic.json', 'reference-federal-states.json'])('Same results as before: %s', (fileName) => {
	const reference: Reference = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../fixtures', fileName), 'utf8'));
	const data = new MigrationData();
	for (const [year, names, values] of reference.sets) data.setMatrix(year, names, Float64Array.from(values.flat().map(toNumber)));
	for (const [area, year, inhabitants] of reference.pop) data.setPopulation(area, year, toNumber(inhabitants));

	const firstLocation = reference.names.toSorted((a, b) => a.localeCompare(b))[0];
	const toSelection = ({ theme, processing, location, inside, years }: ReferenceCase): Selection => ({ theme, processing, location, includeInside: inside, years });
	const describeCase = ({ theme, processing, location, inside, years }: ReferenceCase) => `${theme} ${processing} ${location} ${inside ? 'with' : 'without'} inside, ${years.length} years`;

	/** Without any year the old version showed all areas without values, now there is nothing. */
	const cases = reference.cases.filter((item) => item.years.length > 0);

	function compare(calculate: (selection: Selection) => unknown[], getExpected: (item: ReferenceCase) => Value[][] | undefined) {
		let compared = 0;
		for (const item of cases) {
			const expected = getExpected(item);
			if (!expected) continue;
			expect(normalize(calculate(toSelection(item))), describeCase(item)).toEqual(normalize(expected));
			compared++;
		}
		expect(compared).toBeGreaterThan(0);
	}

	test('flows', () => {
		compare((selection) => analysis.calculateFlows(data, selection).map((item) => [selection.theme === 'Von' ? item.Nach : item.Von, item.Wert]), (item) => item.values);
	});

	test('timeline', () => {
		compare((selection) => analysis.calculateTimeline(data, selection).map((item) => [item.Jahr, item.Zuzug, item.Wegzug, item.Saldo]), (item) => item.timeline);
	});

	test('statistics per year', () => {
		compare(
			(selection) => analysis.calculateStatistics(data, selection).map((item) => [item.year, item.mean, item.meanIn, item.meanOut, item.medianIn, item.medianOut, item.maxOut, item.maxIn]),
			(item) => item.statistics,
		);
	});

	test.each(['year', 'location'] as const)('index in relation to a %s', (type) => {
		const indexReference: IndexReference = { type, year: data.getYears()[0], location: firstLocation };
		compare((selection) => analysis.calculateIndex(data, selection, indexReference).map((item) => [item.label, item.result, item.index]), (item) => item[`index_${type}`]);
	});

	test.each(['equidistant', 'stddeviation', 'arithmetic_progression', 'geometric_progression', 'quantile', 'jenks', 'custom'] as const)('classification %s', (algorithm) => {
		let compared = 0;
		for (const item of cases) {
			const expected = item.classes?.[algorithm];
			if (!expected || typeof expected === 'string') continue;
			const values = item.values.map(([, value]) => toNumber(value));
			const classification = new Classification(values, {
				algorithm,
				isRate: item.processing !== 'absolute',
				positiveColors: POSITIVE_COLORS,
				negativeColors: NEGATIVE_COLORS,
				stddevColors: STDDEV_COLORS,
				neutralColor: '#f7f7f7',
				missingColor: MISSING_COLOR,
				customPositive: [1, 2, 3, 4, 5, 6, 7, 8, 9],
				customNegative: [-1, -2, -3, -4, -5, -6, -7, -8, -9],
			});
			const labels = (numbers: number[]) => (numbers.length > 0 ? numbers : null);
			const message = describeCase(item);
			expect(normalize(classification.positiveScale), message).toEqual(normalize(expected.p));
			expect(normalize(classification.negativeScale), message).toEqual(normalize(expected.n));
			expect(normalize(labels(classification.positiveLabels)), message).toEqual(normalize(expected.pl));
			expect(normalize(labels(classification.negativeLabels)), message).toEqual(normalize(expected.nl));
			expect(normalize(classification.stddevScale), message).toEqual(normalize(expected.sd));
			expect(recommendClassCount(values.filter((value) => value > 0)), message).toBe(expected.sp);
			expect(recommendClassCount(values.filter((value) => value < 0)), message).toBe(expected.sn);
			// the colour of missing values was not recorded
			const isKnown = (_: unknown, index: number) => !Number.isNaN(values[index]);
			expect(values.map((value) => classification.getColor(value)).filter(isKnown), message).toEqual(expected.colors.filter(isKnown));
			expect(values.map((value) => classification.getArrowWidth(value)).join(''), message).toBe(expected.arrows);
			compared++;
		}
		expect(compared).toBeGreaterThan(0);
	});
});
