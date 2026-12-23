import type { ScaleBand, ScaleLinear } from 'd3';
import type { ReactNode } from 'react';

export const BORDER_COLOR = '#525252';
export const ZERO_LINE_COLOR = '#3a403d';
/** The selected area itself, which has no value of its own in some diagrams */
export const OWN_AREA_COLOR = '#f7f7f7';

/**
	Appearance is set by attributes and not in the style sheet, because exported images do not know the style sheet.
	Only what happens while hovering is defined there.
 */
export function Svg({ width, height, className, children }: { width: number; height: number; className: string; children: ReactNode }) {
	return (
		<svg className={`chart ${className}`} width={width} height={height} fontFamily="Open Sans, sans-serif" fontSize={13}>
			{children}
		</svg>
	);
}

interface AxisProps {
	scale: ScaleLinear<number, number>;
	ticks?: number;
	/** Lines across the whole diagram */
	gridLength?: number;
	format: (value: number) => string;
	fontSize?: number;
}

/** Axis on the left side for numbers */
export function LeftAxis({ scale, ticks = 10, gridLength = 0, format, fontSize = 10 }: AxisProps) {
	const [start, end] = scale.range();
	return (
		<g fontSize={fontSize} textAnchor="end">
			<line y1={start} y2={end} stroke="black" />
			{scale.ticks(ticks).map((value) => (
				<g key={value} transform={`translate(0,${scale(value)})`}>
					<line x2={-6} stroke="black" />
					{gridLength > 0 && <line x2={gridLength} stroke="#d9d9d9" />}
					<text x={-9} dy="0.32em">{format(value)}</text>
				</g>
			))}
		</g>
	);
}

/** Axis at the bottom for numbers */
export function BottomAxis({ scale, ticks = 10, gridLength = 0, format, fontSize = 10 }: AxisProps) {
	const [start, end] = scale.range();
	return (
		<g fontSize={fontSize} textAnchor="middle">
			<line x1={start} x2={end} stroke="black" />
			{scale.ticks(ticks).map((value) => (
				<g key={value} transform={`translate(${scale(value)},0)`}>
					<line y2={6} stroke="black" />
					{gridLength > 0 && <line y2={-gridLength} stroke="#d9d9d9" />}
					<text y={9} dy="0.71em">{format(value)}</text>
				</g>
			))}
		</g>
	);
}

interface CategoryAxisProps {
	scale: ScaleBand<string>;
	fontSize?: number;
	getLabel?: (key: string) => string;
	highlighted?: string;
}

/** Axis at the bottom with vertical labels */
export function CategoryAxis({ scale, fontSize = 10, getLabel = (key) => key, highlighted }: CategoryAxisProps) {
	const [start, end] = scale.range();
	return (
		<g fontSize={fontSize} textAnchor="end">
			<line x1={start} x2={end} stroke="black" />
			{scale.domain().map((key) => (
				<g key={key} transform={`translate(${scale(key)! + scale.bandwidth() / 2},0)`}>
					<line y2={6} stroke="black" />
					<text transform="rotate(-90)" x={-9} dy="0.32em" fontWeight={key === highlighted ? 'bold' : undefined}>{getLabel(key)}</text>
				</g>
			))}
		</g>
	);
}
