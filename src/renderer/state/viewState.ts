import { calculateFlows } from '../../core/analysis';
import { recommendClassCount } from '../../core/Classification';
import type { Algorithm } from '../../core/Classification';
import type MigrationData from '../../core/MigrationData';
import type { BasedataJson, BaseviewJson } from '../../core/project';
import type { FlowItem, Selection } from '../../core/types';

/** 1: names, 2: arrows, 3: values, 4: identifiers, 5: nothing. Numbered as in the project files. */
export type MapLabels = '1' | '2' | '3' | '4' | '5';

export interface ClassCounts {
	positive: number;
	negative: number;
}

/** What the user selected on the left side and in the views beside it */
export interface ViewState extends Selection {
	algorithm: Algorithm;
	positiveColors: string;
	negativeColors: string;
	/** Null as long as the recommended numbers are used */
	classCounts: ClassCounts | null;
	selectionTab: number;
	/** Shown view (map, table, ...) per position in the layout, starting at 1 */
	dashboards: (string | null)[];
	mapLabels: MapLabels;
	showOnlineMap: boolean;
}

export function createViewState(): ViewState {
	return {
		theme: 'Von',
		processing: 'absolute',
		location: null,
		includeInside: true,
		years: [],
		algorithm: 'equidistant',
		positiveColors: 'rot',
		negativeColors: 'blau',
		classCounts: null,
		selectionTab: 0,
		dashboards: [],
		mapLabels: '1',
		showOnlineMap: true,
	};
}

export function recommendClassCounts(flows: FlowItem[]): ClassCounts {
	const values = flows.map((item) => item.Wert);
	return {
		positive: recommendClassCount(values.filter((value) => value > 0)),
		negative: recommendClassCount(values.filter((value) => value < 0)),
	};
}

export function viewStateToJson(view: ViewState, data: MigrationData): { baseview: BaseviewJson; basedata: BasedataJson } {
	const classCounts = view.classCounts ?? recommendClassCounts(calculateFlows(data, view));
	return {
		baseview: {
			algorithm: view.algorithm,
			positiveColors: view.positiveColors,
			negativeColors: view.negativeColors,
			positiveClasses: String(classCounts.positive),
			negativeClasses: String(classCounts.negative),
			classcountset: view.classCounts !== null,
			updateclasscount: false,
			activeLeftTab: view.selectionTab,
		},
		basedata: {
			theme: view.theme,
			dataprocessing: view.processing,
			location: view.location,
			migrationsinside: view.includeInside,
			years: view.years,
			viewdata: { dashboards: view.dashboards, showCenter: view.mapLabels, showMap: view.showOnlineMap },
		},
	};
}

/** Projects only contain the views that were visible once. */
export function viewStateFromJson(baseview?: BaseviewJson, basedata?: BasedataJson): ViewState {
	const view = createViewState();
	if (baseview) {
		view.algorithm = baseview.algorithm;
		view.positiveColors = baseview.positiveColors;
		view.negativeColors = baseview.negativeColors;
		view.selectionTab = baseview.activeLeftTab;
		if (baseview.classcountset) view.classCounts = { positive: Number(baseview.positiveClasses), negative: Number(baseview.negativeClasses) };
	}
	if (basedata) {
		view.theme = basedata.theme;
		view.processing = basedata.dataprocessing;
		view.location = basedata.location;
		view.includeInside = basedata.migrationsinside;
		view.years = basedata.years;
		view.dashboards = basedata.viewdata.dashboards;
		view.mapLabels = basedata.viewdata.showCenter as MapLabels;
		view.showOnlineMap = basedata.viewdata.showMap;
	}
	return view;
}
