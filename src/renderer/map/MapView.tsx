import { Slider } from 'primereact/slider';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isRate } from '../../core/types';
import type { OfflineMap } from '../../shared/api';
import { Check, RadioGroup } from '../controls/Choice';
import Section from '../controls/Section';
import Select from '../controls/Select';
import { loadOfflineMaps, useOfflineMaps } from '../state/offlineMaps';
import { useSettings } from '../state/settings';
import { useView } from '../state/ViewContext';
import type { MapLabels } from '../state/viewState';
import Legend from '../views/Legend';
import AreaMap from './AreaMap';

const NO_MAP = '';

export default function MapView() {
	const { t } = useTranslation();
	const { view, change, classification } = useView();
	const { legendPlacement } = useSettings().map;
	const offlineMaps = useOfflineMaps().maps;
	useEffect(() => void loadOfflineMaps(), []);
	const [offlineMap, setOfflineMap] = useState<OfflineMap | null>(null);
	const [opacity, setOpacity] = useState(80);
	const [threshold, setThreshold] = useState(0);

	const labelOptions: { label: string; value: MapLabels }[] = [
		{ label: t('geodataView.names'), value: '1' },
		{ label: t('geodataView.arrows'), value: '2' },
		{ label: t('geodataView.values'), value: '3' },
		{ label: t('geodataView.ids'), value: '4' },
		{ label: t('geodataView.noLabels'), value: '5' },
	];
	const mapOptions = [
		{ label: t('geodataView.none'), value: NO_MAP },
		...offlineMaps.map(({ label, fileName }) => ({ label, value: fileName })),
	];
	// sliders only work with integers
	const sliderFactor = isRate(view.processing) ? 1000 : 1;
	const legend = <div className="p-col-12"><Legend showArrows={view.mapLabels === '2'} /></div>;
	return (
		<div className="p-grid p-component">
			<div className="p-col-12 noprint">
				<Section title={t('geodataView.controlElements')}>
					<div className="p-grid">
						<div className="p-col">
							<strong>{t('geodataView.mapInfo')}</strong>
							<RadioGroup className="option" options={labelOptions} value={view.mapLabels} onChange={(mapLabels) => change({ mapLabels })} />
							<div className="option">
								{t('geodataView.transparency')}
								<Slider className="transparency" value={opacity} onChange={(event) => setOpacity(event.value as number)} />
							</div>
						</div>
						<div className="p-col">
							<strong>{t('geodataView.backgroundMap')}</strong>
							<div className="option">
								<Check label={t('geodataView.onlineMap')} checked={view.showOnlineMap} onChange={(showOnlineMap) => change({ showOnlineMap })} />
							</div>
							<Select
								style={{}} value={offlineMap?.fileName ?? null} options={mapOptions} placeholder={t('geodataView.offlineMap')} disabled={offlineMaps.length === 0}
								onChange={(fileName) => setOfflineMap(offlineMaps.find((map) => map.fileName === fileName) ?? null)}
							/>
						</div>
						{view.mapLabels === '2' && (
							<div className="p-col-12">
								<hr />
								<div className="p-grid p-align-center">
									<p className="p-col-4 option">{t('geodataView.arrowsFilter1')} {threshold / sliderFactor}{t('geodataView.arrowsFilter2')}</p>
									<div className="p-col-8">
										<Slider value={threshold} max={sliderFactor * classification.getMaxAbsoluteValue()} onChange={(event) => setThreshold(event.value as number)} />
									</div>
								</div>
							</div>
						)}
					</div>
				</Section>
			</div>
			{legendPlacement === 'top' && legend}
			<div className="p-col-12">
				<AreaMap offlineMap={offlineMap} opacity={opacity / 100} threshold={threshold / sliderFactor} />
			</div>
			{legendPlacement === 'bottom' && legend}
		</div>
	);
}
