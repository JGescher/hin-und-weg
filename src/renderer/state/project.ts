import Geodata from '../../core/Geodata';
import MigrationData from '../../core/MigrationData';
import type { ProjectFile } from '../../core/project';
import { createStore } from './createStore';
import { clearMessages } from './messages';
import { createViewState, viewStateFromJson, viewStateToJson } from './viewState';
import type { ViewState } from './viewState';

export interface TableFile {
	path: string;
	status: 'running' | 'success' | 'failure';
	message: string;
}

export interface ProjectState {
	/** Arrangement of the views, see DashboardView. 'cls1rs1' is the comparison of two selections. */
	layout: string;
	geodata: Geodata | null;
	shapeFileName: string;
	/** Attribute of the areas that is used in the tables */
	idField: string | null;
	/** Attribute of the areas that is shown to the user */
	nameField: string | null;
	data: MigrationData;
	/** Changes whenever the content of data changed */
	dataVersion: number;
	years: string[];
	hasPopulation: boolean;
	tableFiles: TableFile[];
	/** 0 for the normal layouts, 1 and 2 for the comparison */
	views: Record<number, ViewState>;
}

function createProject(): ProjectState {
	return {
		layout: 's1',
		geodata: null,
		shapeFileName: '',
		idField: 'OT',
		nameField: null,
		data: new MigrationData(),
		dataVersion: 0,
		years: [],
		hasPopulation: false,
		tableFiles: [],
		views: { 0: createViewState(), 1: createViewState(), 2: createViewState() },
	};
}

const store = createStore<ProjectState>(createProject());

export const useProject = store.use;
export const getProject = store.get;
export const changeProject = store.set;

export function changeView(id: number, changes: Partial<ViewState>) {
	const { views } = store.get();
	store.set({ views: { ...views, [id]: { ...views[id], ...changes } } });
}

/** Chooses what is shown at a position of the layout. */
export function showInDashboard(id: number, position: number, name: string) {
	const dashboards = [...store.get().views[id].dashboards];
	dashboards[position] = name;
	changeView(id, { dashboards });
}

/** Has to be called after data were added. */
export function updateData() {
	const { data, dataVersion, views } = store.get();
	const years = data.getYears();
	store.set({
		dataVersion: dataVersion + 1,
		years,
		hasPopulation: data.hasPopulation(),
		// the user should see something as soon as there are data
		views: mapViews(views, (view) => (view.years.length === 0 && years.length > 0 ? { ...view, years: [years[0]] } : view)),
	});
}

export function selectNameField(nameField: string) {
	const { geodata, views } = store.get();
	const [first] = geodata?.getNames(nameField) ?? [];
	store.set({ nameField, views: mapViews(views, (view) => ({ ...view, location: first ?? view.location })) });
}

function mapViews(views: Record<number, ViewState>, change: (view: ViewState) => ViewState): Record<number, ViewState> {
	return Object.fromEntries(Object.entries(views).map(([id, view]) => [id, change(view)]));
}

/** All area names in alphabetical order */
export function useLocations(): string[] {
	return useProject((state) => getLocations(state.geodata, state.nameField));
}

let cachedLocations: { geodata: Geodata; nameField: string; names: string[] } | null = null;
const NO_LOCATIONS: string[] = [];

function getLocations(geodata: Geodata | null, nameField: string | null): string[] {
	if (!geodata || !nameField) return NO_LOCATIONS;
	if (cachedLocations?.geodata !== geodata || cachedLocations.nameField !== nameField) {
		cachedLocations = { geodata, nameField, names: geodata.getNames(nameField) };
	}
	return cachedLocations.names;
}

export function toProjectFile(): ProjectFile {
	const { layout, geodata, shapeFileName, idField, nameField, data, years, hasPopulation, views } = store.get();
	const project: ProjectFile = {
		comparison: {
			dashboard_configuration: layout,
			geodata: geodata?.toJson() ?? null,
			geoId: idField,
			geoName: nameField,
			yearsAvailable: years,
			shapefilename: shapeFileName,
			populationDataLoaded: hasPopulation,
		},
		appdata: { db: { matrices: data.toMatrixRows(), population: data.toPopulationRows() } },
	};
	for (const [id, view] of Object.entries(views)) {
		const { baseview, basedata } = viewStateToJson(view, data);
		project[`baseview${Number(id)}`] = baseview;
		project[`basedata${Number(id)}`] = basedata;
	}
	return project;
}

export function openProjectFile({ comparison, appdata, ...views }: ProjectFile) {
	const data = new MigrationData();
	data.restore(appdata.db.matrices, appdata.db.population);
	clearMessages();
	store.set({
		...createProject(),
		layout: comparison.dashboard_configuration,
		geodata: comparison.geodata ? Geodata.fromJson(comparison.geodata) : null,
		shapeFileName: comparison.shapefilename,
		idField: comparison.geoId,
		nameField: comparison.geoName,
		data,
		dataVersion: store.get().dataVersion + 1,
		years: data.getYears(),
		hasPopulation: comparison.populationDataLoaded,
		views: Object.fromEntries([0, 1, 2].map((id) => [id, viewStateFromJson(views[`baseview${id}`], views[`basedata${id}`])])),
	});
}
