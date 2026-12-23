import { Button } from 'primereact/button';
import { TabPanel, TabView } from 'primereact/tabview';
import { useTranslation } from 'react-i18next';
import type { Algorithm } from '../../core/Classification';
import { COLOR_SCHEMES } from '../../core/colorSchemes';
import type { Processing, Theme } from '../../core/types';
import { USER_COLOR_SCHEMES } from '../../shared/settings';
import { Check, RadioGroup } from '../controls/Choice';
import Section from '../controls/Section';
import Select, { toOptions } from '../controls/Select';
import { addMessage } from '../state/messages';
import { useLocations, useProject } from '../state/project';
import { useView } from '../state/ViewContext';
import type { ClassCounts } from '../state/viewState';

/** Left side: what is shown and how it is classified */
export default function Selections() {
	const { t } = useTranslation();
	const { view, change } = useView();
	return (
		<TabView activeIndex={view.selectionTab} onTabChange={(event) => change({ selectionTab: event.index })} className="selectionstab">
			<TabPanel header={t('baseView.selection')}>
				<LocationSelection />
				<ThemeSelection />
				<YearSelection />
			</TabPanel>
			<TabPanel header={t('baseView.representation')}>
				<ClassificationSelection />
			</TabPanel>
		</TabView>
	);
}

function LocationSelection() {
	const { t } = useTranslation();
	const { view, change } = useView();
	const locations = useLocations();
	return (
		<Section title={t('baseView.polygon')}>
			<Select value={view.location} options={toOptions(locations)} onChange={(location) => change({ location })} />
			<div className="p-col-12">
				<Check label={t('location.insideMigration')} checked={view.includeInside} onChange={(includeInside) => change({ includeInside })} />
			</div>
		</Section>
	);
}

function ThemeSelection() {
	const { t } = useTranslation();
	const { view, change } = useView();
	const hasPopulation = useProject((state) => state.hasPopulation);
	const themes: { label: string; value: Theme }[] = [
		{ label: t('themes.from'), value: 'Von' },
		{ label: t('themes.to'), value: 'Nach' },
		{ label: t('themes.saldi'), value: 'Saldi' },
	];
	const processings: { label: string; value: Processing }[] = [
		{ label: t('themes.value'), value: 'absolute' },
		{ label: t('themes.rate'), value: 'wanderungsrate' },
	];
	return (
		<Section title={t('baseView.theme')}>
			<RadioGroup options={themes} value={view.theme} onChange={(theme) => change({ theme })} />
			{hasPopulation && <hr />}
			{hasPopulation && <RadioGroup options={processings} value={view.processing} onChange={(processing) => change({ processing })} />}
		</Section>
	);
}

function YearSelection() {
	const { t } = useTranslation();
	const { view, change } = useView();
	const availableYears = useProject((state) => state.years);
	const toggle = (year: string, selected: boolean) => {
		change({ years: availableYears.filter((other) => (other === year ? selected : view.years.includes(other))) });
	};
	return (
		<Section title={t('years.year')}>
			<Button onClick={() => change({ years: availableYears })} label={t('years.all')} />{' '}
			<Button onClick={() => change({ years: [] })} label={t('years.none')} />
			<div className="p-grid years">
				{availableYears.map((year) => (
					<div key={year} className="p-col-12">
						<Check label={year} checked={view.years.includes(year)} onChange={(checked) => toggle(year, checked)} />
					</div>
				))}
			</div>
		</Section>
	);
}

const ALGORITHMS: Algorithm[] = ['equidistant', 'arithmetic_progression', 'custom', 'jenks', 'geometric_progression', 'stddeviation', 'quantile'];
const CLASS_COUNTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const SCHEME_LABELS: Record<string, string> = { orange: 'orange', grün: 'green', rot: 'red', blau: 'blue' };

function ClassificationSelection() {
	const { t } = useTranslation();
	const { view, change, classCounts, recommendedClassCounts } = useView();
	const hasData = useProject((state) => state.geodata !== null) && view.years.length > 0;
	const isBalance = view.theme === 'Saldi';

	const setClassCount = (sign: keyof ClassCounts, count: number) => {
		const recommended = recommendedClassCounts[sign];
		if (hasData && count !== recommended && view.classCounts === null) {
			addMessage(t('baseView.warningNumClasses1') + recommended + t('baseView.warningNumClasses2'), 'warning');
		}
		change({ classCounts: { ...classCounts, [sign]: count } });
	};
	const classOptions = CLASS_COUNTS.map((value) => ({ value, label: value + t(value === '1' ? 'classificationSelections.class' : 'classificationSelections.classes') }));
	const schemeOptions = [
		...Object.keys(COLOR_SCHEMES).map((value) => ({ value, label: t('classificationSelections.' + SCHEME_LABELS[value]) })),
		...USER_COLOR_SCHEMES.map((value, index) => ({ value, label: `${t('classificationSelections.scheme')} ${index + 1}` })),
	];
	const algorithms = ALGORITHMS.map((value) => ({ value, label: t('classificationSelections.classifications.' + value) }));

	return (
		<Section title={t('classificationSelections.classification')}>
			<Select value={view.algorithm} options={algorithms} onChange={(algorithm) => change({ algorithm })} />
			{view.algorithm !== 'stddeviation' && (
				<>
					<div className="field-label">{t(isBalance ? 'classificationSelections.scaleAndColorsPositive' : 'classificationSelections.scaleAndColors')}</div>
					<Select value={String(classCounts.positive)} options={classOptions} onChange={(count) => setClassCount('positive', Number(count))} />
					<Select value={view.positiveColors} options={schemeOptions} onChange={(positiveColors) => change({ positiveColors })} />
				</>
			)}
			{view.algorithm !== 'stddeviation' && isBalance && (
				<>
					<div className="field-label">{t('classificationSelections.scaleAndColorsNegative')}</div>
					<Select value={String(classCounts.negative)} options={classOptions} onChange={(count) => setClassCount('negative', Number(count))} />
					<Select value={view.negativeColors} options={schemeOptions} onChange={(negativeColors) => change({ negativeColors })} />
				</>
			)}
			{view.algorithm !== 'stddeviation' && view.classCounts && (
				<Button className="reset-classes" onClick={() => change({ classCounts: null })} label={t('classificationSelections.classesNumber')} />
			)}
		</Section>
	);
}
