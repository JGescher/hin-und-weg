import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { OfflineMapList } from '../shared/api';
import { mergeSettings } from '../shared/settings';
import { log } from './log';
import { loadSettings } from './settingsFile';

/** The installation contains the folder "offline" beside the resources of the application. */
function getDefaultFolder(): string {
	return app.isPackaged ? path.join(process.resourcesPath, '..', 'offline') : path.join(app.getAppPath(), 'offline');
}

/** Reads the list of offline maps. Lines consist of label, file name, x and y of the lower left and of the upper right corner. */
export function readOfflineMaps(): OfflineMapList {
	const { offlinePath, offlineConfigFile } = mergeSettings(loadSettings()).map;
	const list: OfflineMapList = { folder: offlinePath || getDefaultFolder(), maps: [], missingFiles: [] };
	try {
		const lines = fs.readFileSync(path.join(list.folder, offlineConfigFile), 'utf8').split(/\r?\n/);
		for (const line of lines) {
			const [label, fileName, left, bottom, right, top] = line.split(',').map((field) => field.trim());
			if (!fileName) continue;
			if (!fs.existsSync(path.join(list.folder, fileName))) list.missingFiles.push(fileName);
			else list.maps.push({ label, fileName, bounds: [[Number(left), Number(bottom)], [Number(right), Number(top)]] });
		}
	} catch (error) {
		log('debug', `Could not read offline maps: ${error}`);
	}
	return list;
}

/** Only delivers files that are listed as offline maps. */
export async function readOfflineMap(fileName: string): Promise<Uint8Array> {
	const { folder, maps } = readOfflineMaps();
	if (!maps.some((map) => map.fileName === fileName)) throw new Error(`Unknown offline map: ${fileName}`);
	return fs.promises.readFile(path.join(folder, fileName));
}
