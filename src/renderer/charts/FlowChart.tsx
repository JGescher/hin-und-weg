import { InputNumber } from 'primereact/inputnumber';
import { Slider } from 'primereact/slider';
import { useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { filterFlows, getExtent, sortFlows } from '../../core/filter';
import type { SortOrder } from '../../core/filter';
import { isRate } from '../../core/types';
import type { FlowItem } from '../../core/types';
import { Check, RadioGroup } from '../controls/Choice';
import Section from '../controls/Section';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import Legend from '../views/Legend';
import { useWidth } from './useWidth';

export interface FlowDrawingProps {
	/** Filtered and sorted */
	items: FlowItem[];
	width: number;
	showValues: boolean;
	hideMissing: boolean;
	order: SortOrder;
}

interface FlowChartProps {
	drawing: ComponentType<FlowDrawingProps>;
	orders?: SortOrder[];
	/** False if the diagram always shows the values */
	hasValueOption?: boolean;
}

/** Everything that the diagrams of single movements have in common: filter, order, width and legend. */
export default function FlowChart({ drawing: Drawing, orders = ['alphabetical', 'ascending', 'descending'], hasValueOption = false }: FlowChartProps) {
	const { t } = useTranslation();
	const { flows, view } = useView();
	const [ref, availableWidth] = useWidth();
	const [widthPercentage, setWidthPercentage] = useState(100);
	const [order, setOrder] = useState<SortOrder>('alphabetical');
	const [showValues, setShowValues] = useState(false);
	const [hideMissing, setHideMissing] = useState(false);
	const [isUnfiltered, setIsUnfiltered] = useState(false);
	const [isReversed, setIsReversed] = useState(false);
	// a range only makes sense for the kind of values it was selected for
	const kind = view.theme + view.processing;
	const [selected, setSelected] = useState<{ kind: string; range: [number, number] } | null>(null);
	const range = !isUnfiltered && selected?.kind === kind ? selected.range : null;
	const reversed = isReversed && view.theme === 'Saldi';

	const items = useMemo(
		() => sortFlows(filterFlows(flows, view.theme, { range, reversed, hideMissing }), order),
		[flows, view.theme, range, reversed, hideMissing, order],
	);
	const orderOptions = orders.map((value) => ({ value, label: t('charts.' + value) }));
	return (
		<div className="p-grid">
			<div className="p-col-12 noprint">
				<Section title={t('geodataView.controlElements')}>
					<div className="p-grid p-component">
						<div className="p-col-2 option">{t('charts.scaleWidth')}</div>
						<div className="p-col-10">
							<Slider min={50} max={100} value={widthPercentage} onChange={(event) => setWidthPercentage(event.value as number)} />
						</div>
						<RangeSelection
							range={range} reversed={reversed} disabled={isUnfiltered}
							onChange={(newRange) => setSelected({ kind, range: newRange })}
						/>
						<div className="p-col-4">
							<div className="option"><Check label={t('charts.reverse')} checked={isReversed} disabled={view.theme !== 'Saldi'} onChange={setIsReversed} /></div>
							<div className="option"><Check label={t('charts.nofilter')} checked={isUnfiltered} onChange={setIsUnfiltered} /></div>
							<div className="option"><Check label={t('charts.noNaN')} checked={hideMissing} onChange={setHideMissing} /></div>
							{hasValueOption && <div className="option"><Check label={t('charts.values')} checked={showValues} onChange={setShowValues} /></div>}
						</div>
						<div className="p-col-4">
							<div className="option">{t('charts.sort')}</div>
							<RadioGroup className="option" options={orderOptions} value={order} onChange={setOrder} />
						</div>
					</div>
				</Section>
			</div>
			<div className="p-col-12">
				<Legend hideMissing={hideMissing} />
			</div>
			<div className="p-col-12" ref={ref}>
				{availableWidth > 0 && (
					<Drawing items={items} width={Math.round((availableWidth * widthPercentage) / 100)} showValues={showValues} hideMissing={hideMissing} order={order} />
				)}
			</div>
		</div>
	);
}

interface RangeSelectionProps {
	range: [number, number] | null;
	reversed: boolean;
	disabled: boolean;
	onChange: (range: [number, number]) => void;
}

function RangeSelection({ range, reversed, disabled, onChange }: RangeSelectionProps) {
	const { t } = useTranslation();
	const format = useFormat();
	const { flows, view } = useView();
	const isBalance = view.theme === 'Saldi';
	const extent = useMemo(() => getExtent(flows), [flows]);
	const [min, max] = extent;
	const [from, to] = range ?? extent;
	// sliders only work with integers, rates have three decimals
	const factor = isRate(view.processing) ? 1000 : 1;
	const sliderBounds = { min: Math.round(min * factor), max: Math.round(max * factor), disabled };
	const [sliderFrom, sliderTo] = [Math.round(from * factor), Math.round(to * factor)];

	return (
		<>
			<div className="p-col-2 option">{t('charts.dataFilter')}</div>
			<div className="p-col-1 option">{format(min)}</div>
			<div className={`p-col-8 ${reversed ? 'slider-reversed' : ''}`}>
				{isBalance
					? (
						<Slider
							{...sliderBounds} range value={[sliderFrom, sliderTo]}
							onChange={(event) => {
								const [a, b] = event.value as [number, number];
								onChange([a / factor, b / factor]);
							}}
						/>
					)
					: <Slider {...sliderBounds} value={sliderFrom} onChange={(event) => onChange([(event.value as number) / factor, max])} />}
			</div>
			<div className="p-col-1 option">{format(max)}</div>
			<div className="p-col-12 option range">
				{!isBalance && t('charts.slider')}
				{isBalance && t('charts.sliderSaldi1') + (reversed ? format(min) + t('charts.sliderSaldi2') : '')}
				<Bound value={from} disabled={disabled} onChange={(value) => onChange([Math.max(value, min), to])} />
				{isBalance && t(reversed ? 'charts.sliderSaldi3' : 'charts.sliderSaldi2')}
				{isBalance && <Bound value={to} disabled={disabled} onChange={(value) => onChange([from, Math.min(value, max)])} />}
				{isBalance && reversed && t('charts.sliderSaldi2') + format(max)}
			</div>
		</>
	);
}

/** Absolute numbers can also be typed in. */
function Bound({ value, disabled, onChange }: { value: number; disabled: boolean; onChange: (value: number) => void }) {
	const format = useFormat();
	const { view } = useView();
	if (isRate(view.processing)) return <span>{format(value)}</span>;
	return <InputNumber value={value} useGrouping={false} showButtons disabled={disabled} onValueChange={(event) => onChange(event.value ?? 0)} />;
}
