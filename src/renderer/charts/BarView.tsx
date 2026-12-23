import { scaleBand, scaleLinear } from 'd3';
import { useTranslation } from 'react-i18next';
import { formatDecimalSeparator } from '../../core/numbers';
import { partnerOf } from '../../core/types';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import FlowChart from './FlowChart';
import type { FlowDrawingProps } from './FlowChart';
import { getNameMargin } from './names';
import { BORDER_COLOR, BottomAxis, Svg, ZERO_LINE_COLOR } from './Svg';

const MARGIN = { top: 20, right: 15, bottom: 30 };
/** Width of a digit of the values beside the bars */
const DIGIT_WIDTH = 8.5;

export default function BarView() {
	return <FlowChart drawing={Bars} />;
}

function Bars({ items, width }: FlowDrawingProps) {
	const { i18n } = useTranslation();
	const format = useFormat();
	const { view, classification } = useView();
	const names = items.map((item) => partnerOf(item, view.theme));
	const left = getNameMargin(names);
	const innerWidth = width - left - MARGIN.right;
	const height = getHeight(items.length);
	const innerHeight = height - MARGIN.top - MARGIN.bottom;

	const known = items.map((item) => item.Wert).filter((value) => !Number.isNaN(value));
	const isBalance = view.theme === 'Saldi';
	const valueWidth = Math.max(0, ...items.map((item) => format(item.Wert).length)) * DIGIT_WIDTH;
	const x = scaleLinear().domain([Math.min(0, ...known), Math.max(0, ...known)]).range([isBalance ? valueWidth : 0, innerWidth - valueWidth]);
	if (isBalance) x.nice();
	const y = scaleBand().domain(names).range([0, innerHeight]).padding(0.1);
	if (isBalance) y.rangeRound([0, innerHeight]);

	return (
		<Svg className={isBalance ? 'bars balance' : 'bars'} width={width} height={height}>
			<g transform={`translate(${left},${MARGIN.top})`}>
				<g transform={`translate(0,${innerHeight})`}>
					<BottomAxis scale={x} gridLength={innerHeight} format={(value) => formatDecimalSeparator(String(value), i18n.language)} />
				</g>
				<line y2={innerHeight} stroke="black" />
				{items.map(({ Wert }, index) => {
					const name = names[index];
					const isNegative = Wert < 0;
					const end = x(Number.isNaN(Wert) ? 0 : Wert);
					return (
						<g key={name} className="bar" transform={`translate(0,${y(name)})`}>
							<line x2={-6} y1={y.bandwidth() / 2} y2={y.bandwidth() / 2} stroke="black" />
							<text className="name" x={-9} y={y.bandwidth() / 2} dy="0.32em" textAnchor="end" fontSize={12}>{name}</text>
							<rect
								x={Math.min(end, x(0))} width={Math.abs(end - x(0))} height={y.bandwidth()}
								fill={classification.getColor(Wert)} stroke={BORDER_COLOR} strokeWidth={isBalance ? 0.5 : 1} strokeOpacity={0.75}
							/>
							<text x={end + (isNegative ? -1 : 1)} y={y.bandwidth() - 2.55} textAnchor={isNegative ? 'end' : 'start'} fontSize={15}>{format(Wert)}</text>
						</g>
					);
				})}
				{isBalance && <line x1={x(0)} x2={x(0)} y2={innerHeight} stroke={ZERO_LINE_COLOR} />}
			</g>
		</Svg>
	);
}

function getHeight(count: number): number {
	if (count < 2) return 75;
	if (count === 2) return 100;
	if (count < 6) return count * 35;
	return count * (count < 30 ? 25 : 20);
}
