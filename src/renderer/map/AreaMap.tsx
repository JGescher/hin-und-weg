import type { Feature } from 'geojson';
import L from 'leaflet';
import { Button } from 'primereact/button';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GeoJSON, ImageOverlay, MapContainer, Pane, ScaleControl, TileLayer, useMap } from 'react-leaflet';
import type Geodata from '../../core/Geodata';
import { getAttribute } from '../../core/Geodata';
import { partnerOf } from '../../core/types';
import type { OfflineMap } from '../../shared/api';
import { useProject } from '../state/project';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';
import Arrows from './Arrows';
import Labels from './Labels';

const TILES = 'https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web_light_grau/default/WEBMERCATOR/{z}/{y}/{x}.png';
const ATTRIBUTION = 'Copyright <a href="http://www.bkg.bund.de/" target="_blank" rel="noopener noreferrer">Bundesamt für Kartographie und Geodäsie</a> 2020, <a href="http://sg.geodatenzentrum.de/web_public/Datenquellen_TopPlus_Open.pdf" target="_blank">Datenquellen</a>';
const NO_VALUE_COLOR = '#f7f7f7';
const BORDER_COLOR = '#585858';
const SELECTED_STYLE: L.PathOptions = { color: 'purple', weight: 3, fill: false };

interface AreaMapProps {
	offlineMap: OfflineMap | null;
	/** Opacity of the areas from 0 to 1 */
	opacity: number;
	/** Arrows are only shown for larger values. */
	threshold: number;
}

export default function AreaMap({ offlineMap, opacity, threshold }: AreaMapProps) {
	const { view } = useView();
	const geodata = useProject((state) => state.geodata);
	const nameField = useProject((state) => state.nameField);
	const idField = useProject((state) => state.idField);
	if (!geodata) return null;
	const selected = geodata.features.find((feature) => getAttribute(feature, nameField) === view.location);
	return (
		<MapContainer key={L.stamp(geodata)} bounds={geodata.getBounds()} zoomDelta={0.25} zoomSnap={0}>
			{view.showOnlineMap && <TileLayer attribution={ATTRIBUTION} url={TILES} />}
			<ScaleControl />
			<Pane name="offlineMap" style={{ zIndex: 200 }}>
				{offlineMap && <OfflineMapLayer key={offlineMap.fileName} map={offlineMap} />}
			</Pane>
			<Pane name="areas" style={{ zIndex: 300 }}>
				<Areas geodata={geodata} nameField={nameField} opacity={opacity} />
			</Pane>
			<Pane name="selectedArea" style={{ zIndex: 350 }}>
				{selected && <GeoJSON key={view.location} data={selected} style={SELECTED_STYLE} interactive={false} />}
			</Pane>
			<Pane name="labels" style={{ zIndex: 800, pointerEvents: 'none' }}>
				{view.mapLabels === '1' && <Labels geodata={geodata} getText={(feature) => getAttribute(feature, nameField)} />}
				{view.mapLabels === '3' && <ValueLabels geodata={geodata} nameField={nameField} />}
				{view.mapLabels === '4' && <Labels geodata={geodata} getText={(feature) => getAttribute(feature, idField)} />}
			</Pane>
			{view.mapLabels === '2' && selected && <Arrows geodata={geodata} nameField={nameField} selected={selected} threshold={threshold} />}
			<HomeButton geodata={geodata} />
			<FitToSize geodata={geodata} />
		</MapContainer>
	);
}

/** Values of the current selection by name of the area. */
function useValues(): Map<string, number> {
	const { flows, view } = useView();
	return useMemo(() => new Map(flows.map((item) => [partnerOf(item, view.theme), item.Wert])), [flows, view.theme]);
}

function Areas({ geodata, nameField, opacity }: { geodata: Geodata; nameField: string | null; opacity: number }) {
	const { view, change, classification } = useView();
	const format = useFormat();
	const values = useValues();
	const tooltip = useMemo(() => L.tooltip({ direction: 'bottom', offset: [0, 10], className: 'area-tooltip' }), []);

	const style = useCallback((feature?: Feature): L.PathOptions => {
		const value = values.get(getAttribute(feature, nameField));
		return {
			fillColor: value === undefined ? NO_VALUE_COLOR : classification.getColor(value),
			color: BORDER_COLOR,
			fillOpacity: opacity,
			weight: 1,
		};
	}, [values, classification, nameField, opacity]);

	const showTooltip = (event: L.LeafletMouseEvent) => {
		const feature: Feature = event.propagatedFrom.feature;
		const name = getAttribute(feature, nameField);
		const value = values.get(name);
		const formatted = value === undefined ? '' : format(value);
		// what is already written on the map is not repeated
		const text = { 1: formatted, 2: `${name} / ${formatted}`, 3: name, 4: `${name} / ${formatted}`, 5: `${name} / ${formatted}` }[view.mapLabels];
		if (text) tooltip.setLatLng(geodata.getCenter(feature)).setContent(document.createTextNode(text) as unknown as HTMLElement).addTo(event.target._map);
	};
	return (
		<GeoJSON
			data={geodata.featureCollection} style={style}
			eventHandlers={{
				click: (event) => change({ location: getAttribute(event.propagatedFrom.feature, nameField) }),
				mouseover: showTooltip,
				mouseout: () => tooltip.remove(),
				remove: () => tooltip.remove(),
			}}
		/>
	);
}

function ValueLabels({ geodata, nameField }: { geodata: Geodata; nameField: string | null }) {
	const { view } = useView();
	const format = useFormat();
	const values = useValues();
	const getText = (feature: Feature) => {
		const value = values.get(getAttribute(feature, nameField));
		return value === undefined ? '' : format(value);
	};
	return <Labels geodata={geodata} getText={getText} isHighlighted={(feature) => getAttribute(feature, nameField) === view.location} />;
}

function OfflineMapLayer({ map }: { map: OfflineMap }) {
	const [url, setUrl] = useState<string | null>(null);
	useEffect(() => {
		let objectUrl: string | null = null;
		let isCurrent = true;
		window.hinUndWeg.readOfflineMap(map.fileName).then((bytes) => {
			if (!isCurrent) return;
			objectUrl = URL.createObjectURL(new Blob([bytes]));
			setUrl(objectUrl);
		}).catch((error) => window.hinUndWeg.log('error', String(error)));
		return () => {
			isCurrent = false;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [map]);
	const bounds = L.latLngBounds(map.bounds.map(([x, y]) => L.Projection.SphericalMercator.unproject(L.point(x, y))));
	return url && <ImageOverlay url={url} bounds={bounds} />;
}

function HomeButton({ geodata }: { geodata: Geodata }) {
	const map = useMap();
	return <Button className="home-button" raised icon="pi pi-home" onClick={() => map.fitBounds(geodata.getBounds())} />;
}

/** Another layout changes the width of the map, which Leaflet does not notice by itself. */
function FitToSize({ geodata }: { geodata: Geodata }) {
	const map = useMap();
	useEffect(() => {
		const observer = new ResizeObserver(() => {
			if (map.getContainer().clientWidth === map.getSize().x) return;
			map.invalidateSize({ animate: false });
			map.fitBounds(geodata.getBounds(), { animate: false });
		});
		observer.observe(map.getContainer());
		return () => observer.disconnect();
	}, [map, geodata]);
	return null;
}
