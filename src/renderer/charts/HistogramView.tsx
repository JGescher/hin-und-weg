import { scaleBand, scaleLinear } from 'd3';
import { useTranslation } from 'react-i18next';
import { countPerClass } from '../../core/histogram';
import { formatDecimalSeparator } from '../../core/numbers';
import { useView } from '../state/ViewContext';
import { CategoryAxis, LeftAxis, Svg } from './Svg';
import { useWidth } from './useWidth';

const HEIGHT = 320;
const MARGIN = { top: 20, right: 30, bottom: 100, left: 50 };

/** How many values belong to each class */
export default function HistogramView() {
	const { i18n } = useTranslation();
	const { view, classification } = useView();
	const [ref, width] = useWidth();
	const bins = countPerClass(classification, view.theme);
	const total = classification.positiveValues.length + classification.negativeValues.length;
	const getPercentage = (count: number) => Math.round((count * 100) / total);
	const innerWidth = width - MARGIN.left - MARGIN.right;
	const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;

	// boundaries can be equal if there are only few values, so they cannot identify a class
	const x = scaleBand().domain(bins.map((_, index) => String(index))).range([0, innerWidth]).padding(0.1);
	const y = scaleLinear().domain([0, Math.max(0, ...bins.map((bin) => getPercentage(bin.count))) + 1]).range([innerHeight, 0]);
	const getLabel = (key: string) => bins[Number(key)].bounds.map((bound) => formatDecimalSeparator(String(bound), i18n.language)).join(' - ');
	return (
		<div ref={ref}>
			{width > 0 && total > 0 && (
				<Svg className="histogram" width={width} height={HEIGHT}>
					<g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
						<LeftAxis scale={y} ticks={15} fontSize={12} format={String} />
						<text transform={`translate(${-MARGIN.left / 2 - 10},${innerHeight / 2}) rotate(-90)`} textAnchor="middle">%</text>
						<g transform={`translate(0,${innerHeight})`}><CategoryAxis scale={x} getLabel={getLabel} /></g>
						{bins.map(({ count, color }, index) => {
							const top = y(getPercentage(count));
							return (
								<g key={index} transform={`translate(${x(String(index))},0)`}>
									<rect y={top} width={x.bandwidth()} height={innerHeight - top} fill={color} />
									<text x={x.bandwidth() / 2} y={top - 3} textAnchor="middle" fontSize={10}>{count}</text>
									<title>{getPercentage(count)}%</title>
								</g>
							);
						})}
					</g>
				</Svg>
			)}
		</div>
	);
}
