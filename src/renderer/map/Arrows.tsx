import type { Feature } from 'geojson';
import L from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import type Geodata from '../../core/Geodata';
import { getAttribute } from '../../core/Geodata';
import { partnerOf } from '../../core/types';
import { useSettings } from '../state/settings';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';

/** How far the arrows are bent in relation to their length */
const CURVATURE = 0.75;
const CURVE_POINTS = 32;
const ARROW_HEAD_ID = 'arrow-head';

interface ArrowsProps {
	geodata: Geodata;
	nameField: string | null;
	selected: Feature;
	threshold: number;
}

/** Curves between the selected area and all others whose value is above the threshold. Only outgoing ones have a head. */
export default function Arrows({ geodata, nameField, selected, threshold }: ArrowsProps) {
	const map = useMap();
	const { flows, view, classification } = useView();
	const format = useFormat();
	const colors = useSettings()['user-colors'];
	useEffect(() => {
		const outgoingColor = '#' + colors['arrow-positive-color'];
		const incomingColor = '#' + colors['arrow-negative-color'];
		const features = new Map(geodata.features.map((feature) => [getAttribute(feature, nameField), feature]));
		const center = geodata.getCenter(selected);
		const layer = L.layerGroup([L.circle(center, { radius: 200, color: '#c7c7c7', fillOpacity: 1, interactive: false, pane: 'markerPane' })]).addTo(map);
		for (const item of flows) {
			const partner = partnerOf(item, view.theme);
			const feature = features.get(partner);
			if (!feature || feature === selected || !(Math.abs(item.Wert) > threshold)) continue;
			const isOutgoing = view.theme === 'Von' || (view.theme === 'Saldi' && item.Wert < 0);
			const target = geodata.getCenter(feature);
			const color = isOutgoing ? outgoingColor : incomingColor;
			const arrow = L.polyline(isOutgoing ? createCurve(map, center, target) : createCurve(map, target, center), {
				color,
				weight: classification.getArrowWidth(item.Wert),
				opacity: 1,
				smoothFactor: 0,
			}).addTo(layer);
			if (isOutgoing) addArrowHead(arrow.getElement() as SVGPathElement);
			const label = document.createElement('span');
			label.textContent = `${partner} ¦ ${format(item.Wert)}`;
			label.style.backgroundColor = color;
			const tooltip = L.tooltip(target, { content: label, direction: 'center', className: 'arrow-label', opacity: 0.7 });
			arrow.on({ mouseover: () => tooltip.addTo(map), mouseout: () => tooltip.remove(), remove: () => tooltip.remove() });
		}
		return () => void layer.remove();
	}, [map, geodata, nameField, selected, threshold, flows, view.theme, classification, format, colors]);
	return null;
}

/** Points of a quadratic Bézier curve, which is bent to the same side as seen from its start. */
function createCurve(map: L.Map, from: L.LatLngExpression, to: L.LatLngExpression): L.LatLng[] {
	const start = map.project(from);
	const end = map.project(to);
	const middle = start.add(end).divideBy(2);
	const half = start.subtract(middle);
	const control = middle.add(L.point(-half.y, half.x).multiplyBy(CURVATURE));
	return Array.from({ length: CURVE_POINTS + 1 }, (_, index) => {
		const t = index / CURVE_POINTS;
		const point = start.multiplyBy((1 - t) ** 2).add(control.multiplyBy(2 * t * (1 - t))).add(end.multiplyBy(t ** 2));
		return map.unproject(point);
	});
}

/** The marker has to be in the same SVG as the arrow, otherwise it would be missing in exported images. */
function addArrowHead(path: SVGPathElement) {
	const svg = path.ownerSVGElement!;
	if (!svg.querySelector('marker')) {
		svg.insertAdjacentHTML('afterbegin', `
			<marker id="${ARROW_HEAD_ID}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
				<path d="M 0 0 L 10 5 L 0 10 z" fill="#FF0000" />
			</marker>
		`);
	}
	path.setAttribute('marker-end', `url(#${ARROW_HEAD_ID})`);
}
