import { line, rgb, scaleBand, scaleLinear } from 'd3';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { calculateTimeline } from '../../core/analysis';
import { formatDecimalSeparator } from '../../core/numbers';
import { isRate } from '../../core/types';
import type { TimelineItem } from '../../core/types';
import { useProject } from '../state/project';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import { CategoryAxis, LeftAxis, Svg, ZERO_LINE_COLOR } from './Svg';
import { useWidth } from './useWidth';

const MARGIN = { x: 100, top: 10, bottom: 40 };

export default function TimelineView() {
	const { view } = useView();
	const [ref, width] = useWidth();
	const data = useProject((state) => state.data);
	const dataVersion = useProject((state) => state.dataVersion);
	// data is changed in place, which is indicated by dataVersion
	const items = useMemo(() => calculateTimeline(data, view), [data, dataVersion, view.location, view.processing, view.years]);
	return (
		<div className="p-grid">
			<div className="p-col-12"><TimelineLegend /></div>
			<div className="p-col-12" ref={ref}>{width > 0 && items.length > 0 && <Timeline items={items} width={width} />}</div>
		</div>
	);
}

/** Incoming movements above and outgoing ones below the zero line. The black line connects the net migration. */
function Timeline({ items, width }: { items: TimelineItem[]; width: number }) {
	const { t, i18n } = useTranslation();
	const format = useFormat();
	const { view, classification } = useView();
	const [incomingColor, positiveColor] = classification.getTimelineColors(true);
	const [outgoingColor, negativeColor] = classification.getTimelineColors(false);
	const innerWidth = width - 2 * MARGIN.x;
	const innerHeight = width / 2 - 20;

	const values = items.flatMap(({ Zuzug, Wegzug, Saldo }) => [Zuzug, Wegzug, ...(isRate(view.processing) ? [Saldo] : [])]).filter((value) => !Number.isNaN(value));
	const [min, max] = [Math.min(0, ...values), Math.max(0, ...values)];
	const padding = (max - min) / 9;
	const y = scaleLinear().domain([min - padding, max + padding]).range([innerHeight, 0]);
	const x = scaleBand().domain(items.map((item) => item.Jahr)).range([0, innerWidth]).padding(getBarPadding(items.length));
	const getCenter = (item: TimelineItem) => x(item.Jahr)! + x.bandwidth() / 2;
	const createLine = line<TimelineItem>().x(getCenter).y((item) => y(item.Saldo)).defined((item) => !Number.isNaN(item.Saldo));
	const radius = Math.min(10, Math.max(2, innerWidth / items.length / 16));

	return (
		<Svg className="timeline" width={width} height={innerHeight + MARGIN.top + MARGIN.bottom}>
			<g transform={`translate(${MARGIN.x},${MARGIN.top})`}>
				{items.map((item) => (
					<g key={item.Jahr} className="year">
						{!Number.isNaN(item.Zuzug) && (
							<rect
								x={x(item.Jahr)} y={y(item.Zuzug)} width={x.bandwidth()} height={y(0) - y(item.Zuzug)}
								fill={incomingColor} stroke={rgb(incomingColor).darker().toString()}
							/>
						)}
						{!Number.isNaN(item.Wegzug) && (
							<rect
								x={x(item.Jahr)} y={y(0)} width={x.bandwidth()} height={y(item.Wegzug) - y(0)}
								fill={outgoingColor} stroke={rgb(outgoingColor).darker().toString()}
							/>
						)}
						<Title item={item} />
					</g>
				))}
				<LeftAxis scale={y} ticks={9} format={(value) => formatDecimalSeparator(String(value), i18n.language)} />
				<g transform={`translate(0,${innerHeight})`}><CategoryAxis scale={x} /></g>
				<line x2={innerWidth} y1={y(0)} y2={y(0)} stroke={ZERO_LINE_COLOR} />
				<path d={createLine(items) ?? ''} stroke="black" strokeWidth={2.5} fill="none" pointerEvents="none" />
				{items.filter((item) => !Number.isNaN(item.Saldo)).map((item) => (
					<circle key={item.Jahr} r={radius} cx={getCenter(item)} cy={y(item.Saldo)} fill={item.Saldo < 0 ? negativeColor : positiveColor} stroke="black">
						<Title item={item} />
					</circle>
				))}
			</g>
		</Svg>
	);

	function Title({ item }: { item: TimelineItem }) {
		const entries = [
			[t('timeline.year'), item.Jahr],
			[t('timeline.incoming'), format(item.Zuzug)],
			[t('timeline.outgoing'), format(item.Wegzug)],
			[t('timeline.saldo'), format(item.Saldo)],
		];
		return <title>{entries.map((entry) => entry.join(': ')).join('\n')}</title>;
	}
}

function getBarPadding(count: number): number {
	if (count < 2) return 0.7;
	if (count < 4) return 0.5;
	return count < 6 ? 0.35 : 0.25;
}

function TimelineLegend() {
	const { t } = useTranslation();
	const { view, classification } = useView();
	const [incomingColor, positiveColor] = classification.getTimelineColors(true);
	const [outgoingColor, negativeColor] = classification.getTimelineColors(false);
	const entries = [
		{ x: 2, boxColor: outgoingColor, boxLabel: t('legend.outMovement'), circleColor: negativeColor, circleLabel: t('legend.negativeSaldi') },
		{ x: 171, boxColor: incomingColor, boxLabel: t('legend.inMovement'), circleColor: positiveColor, circleLabel: t('legend.positiveSaldi') },
	];
	return (
		<div className="legend">
			<h4>{t('legend.titleTimeline')}{view.location && `${t('legend.for')}${view.location} (${view.years.join(', ')})`}</h4>
			<svg width={400} height={60} fontFamily="Open Sans, sans-serif" fontSize={13}>
				{entries.map(({ x, boxColor, boxLabel, circleColor, circleLabel }) => (
					<g key={x} transform={`translate(${x},1)`} stroke="#4d4d4d">
						<rect width={20} height={20} fill={boxColor} />
						<text x={25} y={15} stroke="none">- {boxLabel}</text>
						<circle cx={10} cy={36} r={10} fill={circleColor} />
						<text x={25} y={41} stroke="none">- {circleLabel}</text>
					</g>
				))}
			</svg>
		</div>
	);
}
