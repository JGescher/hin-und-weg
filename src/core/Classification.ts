import { BreakMethod, calculateBreaks } from './breaks';

export type Algorithm = BreakMethod | 'custom';

export interface ClassificationOptions {
	algorithm: Algorithm;
	/** Rates keep three decimals, absolute numbers get integer boundaries. */
	isRate: boolean;
	/** One colour per class, from small to large absolute values. */
	positiveColors: string[];
	negativeColors: string[];
	stddevColors: string[];
	neutralColor: string;
	missingColor: string;
	/** Boundaries for the algorithm 'custom' without the zero. */
	customPositive: number[];
	customNegative: number[];
}

const MAX_CLASSES = 9;
const MAX_ARROW_WIDTH = 6;
const STDDEV_CLASSES = 5;
/** Which colours of a scheme stand for bars and line in the timeline, by number of classes. */
const TIMELINE_BRIGHT = [0, 0, 0, 1, 2, 2, 3, 3, 3, 3];
const TIMELINE_DARK = [0, 0, 1, 2, 3, 4, 5, 6, 7, 7];

/** Recommended number of classes: square root of the number of different values. */
export function recommendClassCount(values: number[]): number {
	return Math.min(MAX_CLASSES, Math.max(1, Math.round(Math.sqrt(new Set(values).size))));
}

const ascending = (a: number, b: number) => a - b;

/**
	Divides the values of the current selection into classes and delivers the colours and arrow widths.
 */
export default class Classification {
	/** Known values in ascending order. */
	public readonly positiveValues: number[];
	public readonly negativeValues: number[];
	public readonly hasZeroValues: boolean;
	public readonly hasMissingValues: boolean;
	/** Boundaries as shown in the legend, starting next to zero. Null if there are no such values. */
	public readonly positiveScale: number[] | null;
	public readonly negativeScale: number[] | null;
	public readonly stddevScale: number[] | null;
	/** Boundaries as shown in the histogram, in ascending order. */
	public readonly positiveLabels: number[];
	public readonly negativeLabels: number[];

	constructor(values: number[], public readonly options: ClassificationOptions) {
		const known = values.filter((value) => !Number.isNaN(value));
		this.hasMissingValues = known.length < values.length;
		this.hasZeroValues = known.includes(0);
		const positives = known.filter((value) => value > 0);
		const negatives = known.filter((value) => value < 0);
		this.positiveValues = [...positives].sort(ascending);
		this.negativeValues = [...negatives].sort(ascending);

		const positive = this.calculateRanges(positives, options.positiveColors.length, options.customPositive);
		const negative = this.calculateRanges(negatives, options.negativeColors.length, options.customNegative);
		this.positiveLabels = positive.map((value) => this.round(value));
		this.negativeLabels = negative.map((value) => this.round(value));
		this.positiveScale = positive.length > 0 ? this.toOuterBounds(positive) : null;
		this.negativeScale = negative.length > 0 ? this.toOuterBounds(negative).reverse() : null;
		this.stddevScale = options.algorithm === 'stddeviation' && known.length > 0 ? this.calculateStddevScale(known) : null;
	}

	private round(value: number): number {
		return this.options.isRate ? parseFloat(value.toFixed(3)) : Math.round(value);
	}

	private calculateRanges(values: number[], classes: number, custom: number[]): number[] {
		if (values.length === 0) return [];
		if (this.options.algorithm === 'custom') return [0, ...custom.slice(0, classes).map(Number)].sort(ascending);
		return calculateBreaks(this.options.algorithm, values, classes);
	}

	/** Rounds so that minimum and maximum still belong to the first and last class. */
	private toOuterBounds(ranges: number[]): number[] {
		if (this.options.isRate) return ranges.map((value) => this.round(value));
		return ranges.map((value, index) => (index === 0 ? Math.floor(value) : index === ranges.length - 1 ? Math.ceil(value) : Math.round(value)));
	}

	private calculateStddevScale(values: number[]): number[] {
		const ranges = calculateBreaks('stddeviation', values, STDDEV_CLASSES);
		const [min, max] = [Math.min(...values), Math.max(...values)];
		const [lower, upper] = [ranges[0], ranges[ranges.length - 1]];
		return [
			min < lower ? min - 1 : Math.floor(lower),
			...ranges.map((value) => this.round(value)),
			max > upper ? max + 1 : Math.ceil(upper),
		];
	}

	public getColor(value: number): string {
		const { algorithm, positiveColors, negativeColors, stddevColors, neutralColor, missingColor } = this.options;
		if (Number.isNaN(value)) return missingColor;
		if (algorithm === 'stddeviation') return colorInScale(value, this.stddevScale, stddevColors) ?? stddevColors[3];
		if (value === 0) return neutralColor;
		if (value > 0) return colorInScale(value, this.positiveScale, positiveColors) ?? positiveColors[positiveColors.length - 1];
		return colorInScale(-value, this.negativeScale?.map((bound) => -bound) ?? null, negativeColors) ?? negativeColors[negativeColors.length - 1];
	}

	/** Bright and dark colour for the timeline. */
	public getTimelineColors(positive: boolean): [string, string] {
		const colors = positive ? this.options.positiveColors : this.options.negativeColors;
		return [colors[TIMELINE_BRIGHT[colors.length]], colors[TIMELINE_DARK[colors.length]]];
	}

	public getMaxAbsoluteValue(): number {
		return Math.max(0, -(this.negativeValues[0] ?? 0), this.positiveValues[this.positiveValues.length - 1] ?? 0);
	}

	public getArrowWidth(value: number): number {
		if (Number.isNaN(value) || value === 0) return 0;
		const scale = value > 0 ? this.positiveScale : this.negativeScale;
		if (scale === null) return MAX_ARROW_WIDTH / 2;
		const index = scale.findIndex((bound) => (value > 0 ? value < bound : value > bound));
		return index < 0 ? MAX_ARROW_WIDTH : arrowWidthForClass(index, scale.length);
	}
}

export function arrowWidthForClass(index: number, count: number): number {
	return Math.max(1, Math.floor((index / count) * MAX_ARROW_WIDTH));
}

/** Boundaries are ascending. A value on a boundary belongs to the class above, except for the last boundary. */
function colorInScale(value: number, scale: number[] | null, colors: string[]): string | undefined {
	if (scale === null) return undefined;
	for (let i = 0; i < scale.length; i++) {
		if (i < scale.length - 1 && value === scale[i]) return colors[i];
		if (value < scale[i]) return colors[i - 1];
	}
	return undefined;
}
