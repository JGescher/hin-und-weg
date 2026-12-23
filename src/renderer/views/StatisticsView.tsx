import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { calculateStatistics, calculateSummary } from '../../core/analysis';
import type { FlowItem } from '../../core/types';
import HistogramView from '../charts/HistogramView';
import { useProject } from '../state/project';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';

export default function StatisticsView() {
	const { t } = useTranslation();
	const format = useFormat();
	const { view, flows } = useView();
	const summary = useMemo(() => calculateSummary(flows, view.theme), [flows, view.theme]);
	const themeText = { Von: t('themes.from'), Nach: t('themes.to'), Saldi: t('themes.saldi') }[view.theme];

	const describe = (item: FlowItem | null, place: string) => (item ? format(Math.abs(item.Wert)) + place : '0');
	const rows = [
		[t('statistics.mean') + ':', format(summary.mean)],
		[t('statistics.median') + ':', format(summary.median)],
		[t('statistics.maxIncoming'), describe(summary.largestInflow, t('statistics.from') + summary.largestInflow?.Von)],
		[t('statistics.maxOutgoing'), describe(summary.largestOutflow, t('statistics.to') + summary.largestOutflow?.[view.theme === 'Von' ? 'Nach' : 'Von'])],
		[t('statistics.variance'), format(summary.variance)],
		[t('statistics.stdeviation'), format(Math.sqrt(summary.variance))],
		[t('statistics.mode'), format(summary.mode)],
	];
	return (
		<div className="p-grid">
			<div className="p-col-12">
				<h3>{t('statistics.title1')} {themeText} {view.location}{t('statistics.title2')}{view.years.join(', ')}</h3>
				<hr />
			</div>
			<table className="p-col-4">
				<tbody>
					{rows.map(([name, value]) => (
						<tr key={name}>
							<th align="right">{name}</th>
							<td>{value}</td>
						</tr>
					))}
				</tbody>
			</table>
			<div className="p-col-8"><HistogramView /></div>
			<div className="scrollable p-col-12"><YearTable /></div>
		</div>
	);
}

function YearTable() {
	const { t } = useTranslation();
	const format = useFormat();
	const { view } = useView();
	const data = useProject((state) => state.data);
	const dataVersion = useProject((state) => state.dataVersion);
	// data is changed in place, which is indicated by dataVersion
	const statistics = useMemo(() => calculateStatistics(data, view), [data, dataVersion, view.location, view.processing]);
	return (
		<table className="year-statistics">
			<thead>
				<tr>
					<th rowSpan={2}>{t('statistics.year')}</th>
					<th colSpan={3}>{t('statistics.mean')}</th>
					<th colSpan={2}>{t('statistics.median')}</th>
					<th colSpan={2}>{t('statistics.most')}</th>
				</tr>
				<tr>
					<th>{t('statistics.saldi')}</th>
					{['mean', 'median', 'most'].flatMap((key) => [
						<th key={key + 'in'}>{t('statistics.incoming')}</th>,
						<th key={key + 'out'}>{t('statistics.outgoing')}</th>,
					])}
				</tr>
			</thead>
			<tbody>
				{statistics.map(({ year, mean, meanIn, meanOut, medianIn, medianOut, maxIn, maxOut }) => (
					<tr key={year}>
						<th>{year}</th>
						{[mean, meanIn, meanOut, medianIn, medianOut, maxIn, maxOut].map((value, index) => <td key={index}>{format(value)}</td>)}
					</tr>
				))}
			</tbody>
		</table>
	);
}
