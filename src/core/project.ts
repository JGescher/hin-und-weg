import type { Algorithm } from './Classification';
import type { GeodataJson } from './Geodata';
import type { MatrixRow, PopulationRow } from './MigrationData';
import type { Processing, Theme } from './types';

/**
	Content of a project file. The names must not change, as old project files still have to be readable.
	The numbers behind baseview and basedata are 0 for the normal layouts and 1 and 2 for the comparison.
 */
export interface ProjectFile {
	comparison: {
		dashboard_configuration: string;
		geodata: GeodataJson | null;
		geoId: string | null;
		geoName: string | null;
		yearsAvailable: string[];
		shapefilename: string;
		populationDataLoaded: boolean;
	};
	appdata: { db: { matrices: MatrixRow[]; population: PopulationRow[] } };
	[key: `baseview${number}`]: BaseviewJson | undefined;
	[key: `basedata${number}`]: BasedataJson | undefined;
}

/** How a view classifies and colours its values */
export interface BaseviewJson {
	algorithm: Algorithm;
	positiveColors: string;
	negativeColors: string;
	positiveClasses: string;
	negativeClasses: string;
	classcountset: boolean;
	/** Only for older versions of the program: recommended number of classes has to be calculated */
	updateclasscount: boolean;
	activeLeftTab: number;
}

/** What a view shows */
export interface BasedataJson {
	theme: Theme;
	dataprocessing: Processing;
	location: string | null;
	migrationsinside: boolean;
	years: string[];
	viewdata: { dashboards: (string | null)[]; showCenter: string; showMap: boolean };
}
