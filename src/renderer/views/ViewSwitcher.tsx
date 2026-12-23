import { lazy, Suspense, useEffect } from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import BarView from '../charts/BarView';
import ChordView from '../charts/ChordView';
import IndexView from '../charts/IndexView';
import SankeyView from '../charts/SankeyView';
import TimelineView from '../charts/TimelineView';
import Select from '../controls/Select';
import MapView from '../map/MapView';
import { showInDashboard, useProject } from '../state/project';
import type { ProjectState } from '../state/project';
import { startupInfo } from '../state/settings';
import { useView } from '../state/ViewContext';
import type { ViewState } from '../state/viewState';
import ImportView from './ImportView';
import ProjectInfo from './ProjectInfo';
import SettingsView from './SettingsView';
import StatisticsView from './StatisticsView';
import SystemInfo from './SystemInfo';
import { FlowTable } from './TableView';

interface ViewDefinition {
	label: string;
	component: ComponentType;
	/** Views without this function can always be selected. */
	isAvailable?: (project: ProjectState, view: ViewState) => boolean;
}

const hasYears = (project: ProjectState) => project.years.length > 0;
const hasValues = (project: ProjectState, view: ViewState) => hasYears(project) && view.location !== null;
const isDevelopment = () => startupInfo.isDevelopment;

/** The names are part of the project files and of the menu. */
const VIEWS: Record<string, ViewDefinition> = {
	'map': { label: 'viewSwitcher.map', component: MapView, isAvailable: hasYears },
	'table': { label: 'viewSwitcher.table', component: FlowTable, isAvailable: hasYears },
	'd3-bar': { label: 'viewSwitcher.barChart', component: BarView, isAvailable: hasValues },
	'd3-sankey': { label: 'viewSwitcher.sankey', component: SankeyView, isAvailable: hasValues },
	'd3-chord': { label: 'viewSwitcher.chord', component: ChordView, isAvailable: hasValues },
	'd3-timeline': { label: 'viewSwitcher.timeline', component: TimelineView, isAvailable: hasValues },
	'index': { label: 'viewSwitcher.index', component: IndexView, isAvailable: hasYears },
	'statistics': { label: 'viewSwitcher.statistics', component: StatisticsView, isAvailable: (project, view) => hasValues(project, view) && view.years.length > 0 },
	'file': { label: 'viewSwitcher.file', component: ImportView },
	// loads the SQL database
	'db': { label: 'viewSwitcher.database', component: lazy(() => import('./DatabaseView')), isAvailable: (project) => isDevelopment() && hasYears(project) },
	'settings': { label: 'viewSwitcher.settings', component: SettingsView },
	'systeminfo': { label: 'viewSwitcher.systeminfo', component: SystemInfo, isAvailable: isDevelopment },
	'projektinfo': { label: 'viewSwitcher.projectinfo', component: ProjectInfo },
};

/** One frame of the dashboard with the selection of what it shows */
export default function ViewSwitcher({ position }: { position: number }) {
	const { t } = useTranslation();
	const { id, view } = useView();
	const project = useProject((state) => state);
	const available = Object.keys(VIEWS).filter((name) => VIEWS[name].isAvailable?.(project, view) ?? true);
	const defaultView = project.geodata ? 'map' : 'file';
	const current = view.dashboards[position] ?? defaultView;

	const show = (name: string) => showInDashboard(id, position, name);
	useEffect(() => {
		// stay with the default, even if the other one becomes the default as soon as geodata are loaded
		if (!view.dashboards[position]) show(defaultView);
	});
	useEffect(() => window.hinUndWeg.enableMenuItems(available), [available.join()]);
	useEffect(() => {
		// the menu controls the first view only
		if (position !== 1) return undefined;
		return window.hinUndWeg.onMenu('viewswitcher', (name) => {
			if (available.includes(name)) show(name);
		});
	});

	const CurrentView = VIEWS[current]?.component;
	const isImporting = current === 'file' && !hasYears(project);
	return (
		<div className="viewswitcher">
			<div className="p-grid">
				<div className="p-col-4 p-component noprint">{t(isImporting ? 'viewSwitcher.fileImport' : 'viewSwitcher.selectVisOrFunc')}</div>
				<div className="p-col-8 noprint">
					{!isImporting && <Select value={current} options={available.map((name) => ({ value: name, label: t(VIEWS[name].label) }))} onChange={show} />}
				</div>
				<div className="p-col-12">
					<Suspense>{CurrentView && <CurrentView />}</Suspense>
				</div>
			</div>
		</div>
	);
}
