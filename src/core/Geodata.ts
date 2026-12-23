import bbox from '@turf/bbox';
import centerOfMass from '@turf/center-of-mass';
import type { Feature, FeatureCollection } from 'geojson';
import proj4 from 'proj4';
import { reproject } from 'reproject';
import * as shapefile from 'shapefile';

const WGS84 = 'WGS84';
/** Leading zeros of identifiers often get lost when tables are edited in a spreadsheet. */
const ID_PREFIXES = ['', '0', '00', '000'];

/** [latitude, longitude] as expected by Leaflet */
export type Position = [number, number];

export interface ShapeFiles {
	shp: ArrayBuffer;
	dbf: ArrayBuffer;
	prj: string;
}

/** Content of project files */
export interface GeodataJson {
	featureCollection: FeatureCollection;
	projection: string;
}

/**
	The areas of the map in WGS 84. Bounds, centres and identifiers are only computed once.
 */
export default class Geodata {
	public readonly features: Feature[];
	/** Attributes which can be used as identifier or name */
	public readonly fields: string[];
	private centers = new Map<Feature, Position>();
	private bounds: [Position, Position] | null = null;
	private featuresById = new Map<string, Map<string, Feature>>();

	constructor(public readonly featureCollection: FeatureCollection) {
		this.features = featureCollection.features;
		this.fields = Object.keys(this.features[0]?.properties ?? {});
	}

	public static async read(files: ShapeFiles): Promise<Geodata> {
		const features = await shapefile.read(files.shp, files.dbf, { encoding: 'UTF-8' });
		return Geodata.fromJson({ featureCollection: features, projection: files.prj });
	}

	public static fromJson({ featureCollection, projection }: GeodataJson): Geodata {
		if (projection === WGS84) return new Geodata(featureCollection);
		return new Geodata(reproject(featureCollection, proj4(projection), proj4(WGS84)));
	}

	public toJson(): GeodataJson {
		return { featureCollection: this.featureCollection, projection: WGS84 };
	}

	/** South west and north east corner of all areas */
	public getBounds(): [Position, Position] {
		if (!this.bounds) {
			const [west, south, east, north] = bbox(this.featureCollection);
			this.bounds = [[south, west], [north, east]];
		}
		return this.bounds;
	}

	public getCenter(feature: Feature): Position {
		let center = this.centers.get(feature);
		if (!center) {
			const [longitude, latitude] = centerOfMass(feature).geometry.coordinates;
			this.centers.set(feature, (center = [latitude, longitude]));
		}
		return center;
	}

	/** Names of all areas in alphabetical order */
	public getNames(nameField: string): string[] {
		return this.features.map((feature) => getAttribute(feature, nameField)).sort((a, b) => a.localeCompare(b));
	}

	public findName(idField: string, nameField: string, id: string): string | null {
		if (!id) return null;
		let features = this.featuresById.get(idField);
		if (!features) {
			features = new Map();
			for (const feature of this.features) {
				const key = getAttribute(feature, idField);
				if (!features.has(key)) features.set(key, feature);
			}
			this.featuresById.set(idField, features);
		}
		for (const prefix of ID_PREFIXES) {
			const feature = features.get(prefix + id);
			if (feature) return feature.properties?.[nameField] == null ? null : getAttribute(feature, nameField);
		}
		return null;
	}
}

export function getAttribute(feature: Feature | undefined, field: string | null): string {
	return field === null ? '' : String(feature?.properties?.[field] ?? '');
}
