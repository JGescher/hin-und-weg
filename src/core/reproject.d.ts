declare module 'reproject' {
	import type { GeoJSON } from 'geojson';
	import type { Converter } from 'proj4';

	export function reproject<Shape extends GeoJSON>(geojson: Shape, from: Converter, to: Converter): Shape;
}
