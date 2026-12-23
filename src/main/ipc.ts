import { app, ipcMain } from 'electron';
import fs from 'node:fs';
import type { ShapeFileContents, StartupInfo } from '../shared/api';
import { log } from './log';
import { enableMenuItems, saveProject } from './menu';
import { readOfflineMap, readOfflineMaps } from './offlineMaps';
import { loadSettings, saveSettings } from './settingsFile';

function getStartupInfo(): StartupInfo {
	const { node, chrome, electron } = process.versions;
	return {
		settings: loadSettings(),
		version: app.getVersion(),
		isDevelopment: !app.isPackaged,
		system: { node, chrome, electron, platform: process.platform },
	};
}

async function readShapeFile(path: string): Promise<{ [File in keyof ShapeFileContents]: Uint8Array | string }> {
	if (!path.endsWith('.shp')) throw new Error(`${path} is not a shape file`);
	const basePath = path.slice(0, -'.shp'.length);
	const [shp, dbf, prj] = await Promise.all([
		fs.promises.readFile(path),
		fs.promises.readFile(basePath + '.dbf'),
		fs.promises.readFile(basePath + '.prj', 'utf8'),
	]);
	return { shp, dbf, prj };
}

export function registerIpcHandlers() {
	ipcMain.handle('get-startup-info', getStartupInfo);
	ipcMain.handle('save-settings', (_, settings) => saveSettings(settings));
	ipcMain.handle('read-shape-file', (_, path) => readShapeFile(path));
	ipcMain.handle('get-offline-maps', readOfflineMaps);
	ipcMain.handle('read-offline-map', (_, fileName) => readOfflineMap(fileName));
	ipcMain.handle('save-project', (_, content) => saveProject(content));
	ipcMain.on('enable-menu-items', (_, ids) => enableMenuItems(ids));
	ipcMain.on('log', (_, level, message) => log(level, message));
}
