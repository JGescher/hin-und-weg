import type { Feature } from 'geojson';
import L from 'leaflet';
import { useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import type Geodata from '../../core/Geodata';

interface LabelsProps {
	geodata: Geodata;
	getText: (feature: Feature) => string;
	isHighlighted?: (feature: Feature) => boolean;
}

/** A text on every area. The elements stay on the map, a new selection only changes their contents. */
export default function Labels({ geodata, getText, isHighlighted }: LabelsProps) {
	const map = useMap();
	const elements = useMemo(() => geodata.features.map(() => document.createElement('span')), [geodata]);
	useEffect(() => {
		const markers = geodata.features.map((feature, index) => L.marker(geodata.getCenter(feature), {
			icon: L.divIcon({ html: elements[index], className: 'area-label', iconSize: [0, 0] }),
			pane: 'labels',
			interactive: false,
			keyboard: false,
		}));
		const layer = L.layerGroup(markers).addTo(map);
		return () => void layer.remove();
	}, [map, geodata, elements]);
	useEffect(() => {
		geodata.features.forEach((feature, index) => {
			elements[index].textContent = getText(feature);
			elements[index].classList.toggle('highlighted', isHighlighted?.(feature) ?? false);
		});
	});
	return null;
}
