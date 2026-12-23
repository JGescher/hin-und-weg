import { useTranslation } from 'react-i18next';
import { arrowWidthForClass } from '../../core/Classification';
import { formatDecimalSeparator } from '../../core/numbers';
import { useSettings } from '../state/settings';
import { useView } from '../state/ViewContext';

const STROKE = '#4d4d4d';
const BOX_WIDTH = 50;
const BOX_HEIGHT = 20;
/** Space for the labels of the outer boundaries */
const MARGIN = 30;
/** Label "0" with the space around it */
const LABEL_WIDTH = 42;

interface LegendProps {
	/** Shows the width of the arrows below the colours */
	showArrows?: boolean;
	hideMissing?: boolean;
}

export default function Legend({ showArrows = false, hideMissing = false }: LegendProps) {
	const { t } = useTranslation();
	const { view, classification } = useView();
	const colors = useSettings()['user-colors'];
	const { positiveScale, negativeScale, stddevScale, options } = classification;
	const isStddev = options.algorithm === 'stddeviation';
	const themeText = { Von: t('legend.outgoing'), Nach: t('legend.incoming'), Saldi: t('legend.saldi') }[view.theme];
	const outgoingColor = '#' + colors['arrow-positive-color'];
	const incomingColor = '#' + colors['arrow-negative-color'];

	return (
		<div className="legend">
			<h4>
				{t('legend.title')}
				{view.location && `${t('legend.for')}${themeText}${view.location} (${view.years.join(', ')})`}
			</h4>
			{isStddev && stddevScale && <StddevScale bounds={stddevScale} colors={options.stddevColors} />}
			{!isStddev && negativeScale && (
				<Scale
					bounds={negativeScale.toReversed()}
					colors={options.negativeColors.toReversed()}
					arrows={showArrows ? { color: outgoingColor, width: (index) => arrowWidthForClass(negativeScale.length - index, negativeScale.length) } : null}
				/>
			)}
			{!isStddev && positiveScale && (
				<Scale
					bounds={positiveScale}
					colors={options.positiveColors}
					arrows={showArrows ? { color: view.theme === 'Von' ? outgoingColor : incomingColor, width: (index) => arrowWidthForClass(index, positiveScale.length) } : null}
				/>
			)}
			<br />
			<SpecialValues
				zeroColor={classification.hasZeroValues && !isStddev ? options.neutralColor : null}
				missingColor={classification.hasMissingValues && !hideMissing ? options.missingColor : null}
			/>
		</div>
	);
}

interface ScaleProps {
	/** From left to right, one more than colours */
	bounds: number[];
	colors: string[];
	arrows: { color: string; width: (index: number) => number } | null;
}

function Scale({ bounds, colors, arrows }: ScaleProps) {
	const x = (index: number) => index * BOX_WIDTH + MARGIN;
	return (
		<svg width={(bounds.length - 1) * BOX_WIDTH + 2 * MARGIN} height={BOX_HEIGHT + 22}>
			{colors.map((color, index) => <Box key={index} color={color} x={x(index)} y={0} />)}
			{bounds.map((bound, index) => (
				<g key={index}>
					<line x1={x(index)} x2={x(index)} y1={BOX_HEIGHT} y2={BOX_HEIGHT + 10} stroke={STROKE} />
					{arrows && index > 0 && (
						<line x1={x(index - 1) + 3} x2={x(index) - 3} y1={BOX_HEIGHT + 5} y2={BOX_HEIGHT + 5} stroke={arrows.color} strokeWidth={arrows.width(index)} />
					)}
					<Label value={bound} x={x(index)} y={BOX_HEIGHT + 21} />
				</g>
			))}
		</svg>
	);
}

/** Standard deviations above and values below the boundaries */
function StddevScale({ bounds, colors }: { bounds: number[]; colors: string[] }) {
	const { t } = useTranslation();
	const top = 21;
	return (
		<svg width={(bounds.length - 1) * BOX_WIDTH + 2 * MARGIN} height={BOX_HEIGHT + 2 * 22}>
			<Label value={t('legend.stddevlabel')} x={6.5 * BOX_WIDTH + 10} y={9} />
			{colors.map((color, index) => <Box key={index} color={color} x={index * BOX_WIDTH} y={top} />)}
			{bounds.slice(1, -1).map((bound, index) => {
				const x = (index + 1) * BOX_WIDTH;
				return (
					<g key={index}>
						<Label value={index - 2.5} x={x} y={9} />
						<line x1={x} x2={x} y1={11} y2={top + BOX_HEIGHT + 10} stroke={STROKE} />
						<Label value={bound} x={x} y={top + BOX_HEIGHT + 21} />
					</g>
				);
			})}
		</svg>
	);
}

/** Colours for zero and for missing values */
function SpecialValues({ zeroColor, missingColor }: { zeroColor: string | null; missingColor: string | null }) {
	const entries = [{ label: '0', color: zeroColor }, { label: 'NaN', color: missingColor }].filter((entry) => entry.color !== null);
	const top = 6;
	const x = (index: number) => MARGIN + index * (MARGIN + BOX_WIDTH + LABEL_WIDTH);
	return (
		<svg width={x(entries.length)} height={entries.length > 0 ? BOX_HEIGHT + top : 0}>
			{entries.map(({ label, color }, index) => (
				<g key={label}>
					<Box color={color!} x={x(index)} y={top} />
					<Label value={label} x={x(index) + BOX_WIDTH + 18} y={BOX_HEIGHT} />
				</g>
			))}
		</svg>
	);
}

function Box({ color, x, y }: { color: string; x: number; y: number }) {
	return <rect x={x} y={y} width={BOX_WIDTH} height={BOX_HEIGHT} fill={color} stroke={STROKE} />;
}

function Label({ value, x, y }: { value: number | string; x: number; y: number }) {
	const { i18n } = useTranslation();
	return <text x={x} y={y} textAnchor="middle">{typeof value === 'number' ? formatDecimalSeparator(String(value), i18n.language) : value}</text>;
}
