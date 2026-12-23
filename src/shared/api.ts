import type { SavedSettings } from './settings';

export type Language = 'de' | 'en';
export type LogLevel = 'error' | 'warning' | 'success' | 'debug';

export interface StartupInfo {
	settings: SavedSettings;
	version: string;
	/** Database view and system information are only offered while developing. */
	isDevelopment: boolean;
	system: { node: string; chrome: string; electron: string; platform: string };
}

export interface ShapeFileContents {
	shp: ArrayBuffer;
	dbf: ArrayBuffer;
	prj: string;
}

/** Corners in Web Mercator coordinates (EPSG:3857): lower left and upper right */
export type MercatorBounds = [[number, number], [number, number]];

export interface OfflineMap {
	label: string;
	fileName: string;
	bounds: MercatorBounds;
}

export interface OfflineMapList {
	folder: string;
	maps: OfflineMap[];
	missingFiles: string[];
}

/** Messages of the menu to the window */
export interface MenuEvents {
	'language-changed': Language;
	'dashboard': string;
	'viewswitcher': string;
	'export-image': 'png' | 'jpeg';
	'project-open': string;
	'project-save': undefined;
}

/** Everything the window can do outside of its sandbox. Implemented in src/preload, answered by src/main/ipc.ts. */
export interface HinUndWegApi {
	getStartupInfo(): Promise<StartupInfo>;
	saveSettings(settings: SavedSettings): Promise<void>;
	getPath(file: File): string;
	/** Reads the selected .shp file together with the .dbf and .prj files beside it. */
	readShapeFile(file: File): Promise<ShapeFileContents>;
	getOfflineMaps(): Promise<OfflineMapList>;
	readOfflineMap(fileName: string): Promise<ArrayBuffer>;
	/** Writes to the file that was selected in the save dialog. */
	saveProject(content: string): Promise<void>;
	enableMenuItems(ids: string[]): void;
	log(level: LogLevel, message: string): void;
	onMenu<Event extends keyof MenuEvents>(event: Event, listener: (value: MenuEvents[Event]) => void): () => void;
}
