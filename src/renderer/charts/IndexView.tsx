import { line, scaleBand, scaleLinear } from 'd3';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { calculateIndex } from '../../core/analysis';
import { formatDecimalSeparator } from '../../core/numbers';
import type { IndexItem, IndexReference } from '../../core/types';
import Select, { toOptions } from '../controls/Select';
import { useLocations, useProject } from '../state/project';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import { CategoryAxis, LeftAxis, Svg, ZERO_LINE_COLOR } from './Svg';
import { useWidth } from './useWidth';

const MARGIN = { top: 20, right: 15, left: 80 };

/** All values in relation to a reference year or a reference area, which stands for 100 % */
export default function IndexView() {
	const { t } = useTranslation();
	const { view } = useView();
	const [ref, width] = useWidth();
	const years = useProject((state) => state.years);
	const locations = useLocations();
	const [selected, setSelected] = useState<Partial<IndexReference>>({});
	const reference: IndexReference = { type: 'year', year: years[0] ?? '', location: locations[0] ?? '', ...selected };
	const data = useProject((state) => state.data);
	const dataVersion = useProject((state) => state.dataVersion);
	const items = useMemo(
		() => calculateIndex(data, view, reference).toSorted((a, b) => (a.label.toUpperCase() < b.label.toUpperCase() ? -1 : 1)),
		// data is changed in place, which is indicated by dataVersion
		[data, dataVersion, view.theme, view.processing, view.location, view.includeInside, view.years, reference.type, reference.year, reference.location],
	);

	const isYear = reference.type === 'year';
	const themeText = { Von: t('index.themeFrom'), Nach: t('index.themeTo'), Saldi: t('index.themeSaldi') }[view.theme];
	const types: { label: string; value: IndexReference['type'] }[] = [
		{ label: t('index.labelYear'), value: 'year' },
		{ label: t('index.labelSpace'), value: 'location' },
	];
	const change = (changes: Partial<IndexReference>) => setSelected({ ...selected, ...changes });
	const referenceLabel = isYear ? reference.year : reference.location;
	const base = items.find((item) => item.label === referenceLabel)?.result;
	const warning = getWarning();
	return (
		<div>
			<h3>{themeText} {view.location}, {t('index.indexvalue')}: {isYear ? t('index.yearTitle') + reference.year : reference.location} (=100%)</h3>
			<div className="noprint">
				{t('index.select')}{' '}
				<Select style={{}} value={reference.type} options={types} onChange={(type) => change({ type })} />{' '}
				{isYear
					? <Select style={{}} value={reference.year} options={toOptions(years)} onChange={(year) => change({ year })} />
					: <Select style={{ width: '15em' }} value={reference.location} options={toOptions(locations)} onChange={(location) => change({ location })} />}
				<hr />
			</div>
			{warning && <p className="index-warning">{warning}</p>}
			<div ref={ref}>
				{width > 0 && items.length > 0 && <IndexChart items={items} width={width} referenceLabel={referenceLabel} isPercentage={base !== 0} isYear={isYear} />}
			</div>
		</div>
	);

	function getWarning(): string | null {
		if (!view.location) return t('index.warnText7') + t('index.warnText8');
		if (view.years.length === 0) return t('index.warnText6');
		if (isYear && !view.years.includes(reference.year)) return t('index.warnText5');
		if (base === 0) return t('index.warnText') + t('index.warnText2') + t('index.warnText3');
		if (base === undefined || Number.isNaN(base)) return t('index.warnText4') + t('index.warnText2');
		return null;
	}
}

interface IndexChartProps {
	items: IndexItem[];
	width: number;
	referenceLabel: string;
	/** False if the reference is zero, then the values themselves are shown. */
	isPercentage: boolean;
	/** Only years are connected by a line. */
	isYear: boolean;
}

function IndexChart({ items, width, referenceLabel, isPercentage, isYear }: IndexChartProps) {
	const { t, i18n } = useTranslation();
	const format = useFormat();
	const gradientId = useId();
	const { view, classification } = useView();
	const positiveColor = classification.getTimelineColors(true)[0];
	const negativeColor = classification.getTimelineColors(false)[0];
	const missingColor = classification.options.missingColor;
	const formatSeparator = (text: string) => formatDecimalSeparator(text, i18n.language);

	const bottom = Math.max(...items.map((item) => item.label.length)) * (isYear ? 10 : 8) + 10;
	const innerWidth = width - MARGIN.left - MARGIN.right;
	const innerHeight = Math.max(150, (isYear ? 380 : 480) - bottom);

	const getValue = ({ index }: IndexItem) => (index === undefined ? Number.NaN : isPercentage ? index * 100 : index);
	const known = items.filter((item) => !Number.isNaN(getValue(item)));
	const values = known.map(getValue);
	const [min, max] = values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 100];
	const padding = (max - min) / items.length || 1;
	const startsAtZero = min > 0 && items.some((item) => item.result === 0);
	const y = scaleLinear().domain([max + padding, startsAtZero ? 0 : min - padding]).range([0, innerHeight]);
	const x = scaleBand().domain(items.map((item) => item.label)).range([0, innerWidth]).padding(0.25);
	const getCenter = (item: IndexItem) => x(item.label)! + x.bandwidth() / 2;

	/** Colours change where the values are the same as the reference */
	const limit = !isPercentage && view.theme === 'Saldi' ? 0 : 100;
	const limitPosition = `${Math.min(100, Math.max(0, (y(limit) * 100) / innerHeight))}%`;
	const isLimitVisible = y(limit) >= 0 && y(limit) <= innerHeight;
	const results = new Map(items.map((item) => [item.label, item.result]));
	const getLabel = (label: string) => {
		const result = results.get(label)!;
		return Number.isNaN(result) ? `${label} (NaN)` : result === 0 ? `${label} (0)` : label;
	};
	const createLine = line<IndexItem>().x(getCenter).y((item) => y(getValue(item)));

	return (
		<Svg className="index" width={width} height={innerHeight + MARGIN.top + bottom + 40}>
			<linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={innerHeight}>
				<stop offset={limitPosition} stopColor={positiveColor} />
				<stop offset={limitPosition} stopColor={negativeColor} />
			</linearGradient>
			<g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
				<g stroke="#d9d9d9">
					{items.map((item) => <line key={item.label} x1={getCenter(item)} x2={getCenter(item)} y2={innerHeight} />)}
				</g>
				<LeftAxis scale={y} gridLength={innerWidth} fontSize={12} format={(value) => formatSeparator(String(value))} />
				<text transform={`translate(${-MARGIN.left + 12},${innerHeight / 2}) rotate(-90)`} textAnchor="middle">{isPercentage ? '%' : t('index.value')}</text>
				<g transform={`translate(0,${innerHeight})`}><CategoryAxis scale={x} fontSize={12} getLabel={getLabel} highlighted={referenceLabel} /></g>
				{isLimitVisible && <line x2={innerWidth} y1={y(limit)} y2={y(limit)} stroke={ZERO_LINE_COLOR} />}
				{isYear && <path d={createLine(known) ?? ''} stroke={`url(#${gradientId})`} strokeWidth={2.5} fill="none" />}
				{items.map((item) => {
					const value = getValue(item);
					const isReference = item.label === referenceLabel;
					const text = isPercentage ? formatSeparator(value.toFixed(2)) + ' %' : format(value);
					// unknown values are marked on the axis
					const position = Number.isNaN(value) ? innerHeight : y(value);
					return (
						<circle
							key={item.label} r={isReference ? 4 : 3} cx={getCenter(item)} cy={position} stroke="black"
							fill={isReference ? 'black' : Number.isNaN(value) ? missingColor : value < limit ? negativeColor : positiveColor}
						>
							<title>{`${item.label}\n${t('index.index')}: ${text}\n${t('index.value')}: ${format(item.result)}`}</title>
						</circle>
					);
				})}
			</g>
		</Svg>
	);
}
