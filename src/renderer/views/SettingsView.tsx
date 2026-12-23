import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { TabPanel, TabView } from 'primereact/tabview';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { USER_COLOR_SCHEMES } from '../../shared/settings';
import type { Settings } from '../../shared/settings';
import ColorInput from '../controls/ColorInput';
import Select from '../controls/Select';
import { loadOfflineMaps, useOfflineMaps } from '../state/offlineMaps';
import { changeSettings, useSettings } from '../state/settings';

const STYLES = [
	{ label: 'Luna Amber', value: 'luna-amber' },
	{ label: 'Luna Blue', value: 'luna-blue' },
	{ label: 'Luna Green', value: 'luna-green' },
	{ label: 'Luna Pink', value: 'luna-pink' },
	{ label: 'Nova Colored', value: 'nova-colored' },
	{ label: 'Nova Dark', value: 'nova-dark' },
	{ label: 'Nova Light', value: 'nova-light' },
	{ label: 'Rhea', value: 'rhea' },
];

/** Every change is saved at once, except for the class boundaries which have to be checked before. */
export default function SettingsView() {
	const { t } = useTranslation();
	return (
		<TabView className="p-tabview-right">
			<TabPanel header={t('settings.map')}><MapSettings /></TabPanel>
			<TabPanel header={t('settings.colors')}><ColorSettings /></TabPanel>
			<TabPanel header={t('settings.classes')}><ClassSettings /></TabPanel>
			<TabPanel header={t('settings.styles')}><StyleSettings /></TabPanel>
		</TabView>
	);
}

function MapSettings() {
	const { t } = useTranslation();
	const { map } = useSettings();
	const { folder, maps, missingFiles } = useOfflineMaps();
	useEffect(() => void loadOfflineMaps(), []);

	const selectConfigFile = async (file: File | undefined) => {
		if (!file) return;
		await changeSettings('map', { offlinePath: window.hinUndWeg.getPath(file).slice(0, -file.name.length), offlineConfigFile: file.name });
		await loadOfflineMaps();
	};
	const placements: { label: string; value: Settings['map']['legendPlacement'] }[] = [
		{ label: t('settings.underMap'), value: 'bottom' },
		{ label: t('settings.aboveMap'), value: 'top' },
	];
	return (
		<>
			<h1>{t('settings.map')}</h1>
			<LabeledRow label={t('settings.offlineFolder')}>
				<span className="folder">{folder}</span>
				<label className="folder-button">
					<i className="pi pi-folder-open" />
					{t('settings.changeFolder')}
					<input type="file" accept=".txt" hidden onChange={(event) => selectConfigFile(event.target.files?.[0])} />
				</label>
			</LabeledRow>
			<p>{t('settings.offlineImported1')} {maps.length} {t('settings.offlineImported2')}</p>
			{missingFiles.length > 0 && (
				<div className="error-text">
					<p>{t('settings.missingOffline')} {missingFiles.join(', ')}</p>
					<Button label={t('settings.checkFolder')} onClick={loadOfflineMaps} severity="danger" rounded size="small" />
				</div>
			)}
			<hr />
			<LabeledRow label={t('settings.legendPlacement')}>
				<Select value={map.legendPlacement} options={placements} onChange={(legendPlacement) => changeSettings('map', { legendPlacement })} />
			</LabeledRow>
			<hr />
			<SpecialColor name="arrow-positive-color" label={t('settings.arrowsFrom')} />
			<SpecialColor name="arrow-negative-color" label={t('settings.arrowsTo')} />
		</>
	);
}

function ColorSettings() {
	const { t } = useTranslation();
	const schemes = useSettings()['user-color-schemes'];
	const changeColor = (scheme: string, index: number, color: string) => {
		changeSettings('user-color-schemes', { [scheme]: schemes[scheme].with(index, color) });
	};
	return (
		<>
			<h1>{t('settings.colorsUser')}</h1>
			<h2>{t('settings.colorsSpecial')}</h2>
			<SpecialColor name="neutral-color" label={t('settings.colorNeutral')} />
			<SpecialColor name="missing-color" label={t('settings.colorNaN')} />
			{USER_COLOR_SCHEMES.map((scheme, number) => (
				<div key={scheme}>
					<h2>{t('settings.scheme')} {number + 1}</h2>
					{schemes[scheme].map((color, index) => <ColorInput key={index} value={color} onChange={(value) => changeColor(scheme, index, value)} />)}
				</div>
			))}
		</>
	);
}

function SpecialColor({ name, label }: { name: keyof Settings['user-colors']; label: string }) {
	const color = useSettings()['user-colors'][name];
	return (
		<label className="special-color">
			<ColorInput value={color} onChange={(value) => changeSettings('user-colors', { [name]: value })} />
			{label}
		</label>
	);
}

/** The number of input fields. The last class ends one above (or below) the last field, if there are nine classes. */
const BOUNDARIES = 8;

function ClassSettings() {
	const { t } = useTranslation();
	const { classification } = useSettings();
	const [positive, setPositive] = useState(classification.positive);
	const [negative, setNegative] = useState(classification.negative);

	const save = () => {
		const checked = { positive: makeMonotonic(positive, 1), negative: makeMonotonic(negative, -1) };
		setPositive(checked.positive);
		setNegative(checked.negative);
		changeSettings('classification', checked);
	};
	const createInputs = (values: (number | string)[], setValues: (values: (number | string)[]) => void) => (
		values.slice(0, BOUNDARIES).map((value, index) => (
			<InputText key={index} value={String(value)} onChange={(event) => setValues(values.with(index, event.target.value))} />
		))
	);
	return (
		<>
			<h1>{t('settings.classesUser')}</h1>
			<div>{t('settings.classesUser2')}</div>
			<h2>{t('settings.positiveValues')}</h2>
			{createInputs(positive, setPositive)}
			<h2>{t('settings.negativeValues')}</h2>
			{createInputs(negative, setNegative)}
			<div><Button className="save" label={t('settings.save')} onClick={save} /></div>
		</>
	);
}

/** Replaces everything that is not a number or not further away from zero than its predecessor. */
function makeMonotonic(values: (number | string)[], direction: 1 | -1): number[] {
	let last = 0;
	return values.map((value) => {
		const number = parseFloat(String(value));
		last = (number - last) * direction > 0 ? number : last + direction;
		return last;
	});
}

function StyleSettings() {
	const { t } = useTranslation();
	const { style } = useSettings().global;
	return (
		<>
			<h1>{t('settings.styles')}</h1>
			<div>{t('settings.stylesNote')}</div>
			<LabeledRow label={t('settings.style')}>
				<Select value={style} options={STYLES} onChange={(value) => changeSettings('global', { style: value })} />
			</LabeledRow>
		</>
	);
}

function LabeledRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="labeled-row">
			<h4>{label}</h4>
			{children}
		</div>
	);
}
