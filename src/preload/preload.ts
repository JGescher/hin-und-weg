import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type { HinUndWegApi } from '../shared/api';

const api: HinUndWegApi = {
	getStartupInfo: () => ipcRenderer.invoke('get-startup-info'),
	saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
	getPath: (file) => webUtils.getPathForFile(file),
	readShapeFile: (file) => ipcRenderer.invoke('read-shape-file', webUtils.getPathForFile(file)),
	getOfflineMaps: () => ipcRenderer.invoke('get-offline-maps'),
	readOfflineMap: (fileName) => ipcRenderer.invoke('read-offline-map', fileName),
	saveProject: (content) => ipcRenderer.invoke('save-project', content),
	enableMenuItems: (ids) => ipcRenderer.send('enable-menu-items', ids),
	log: (level, message) => ipcRenderer.send('log', level, message),
	onMenu: (event, listener) => {
		const handler = (_: unknown, value: Parameters<typeof listener>[0]) => listener(value);
		ipcRenderer.on(event, handler);
		return () => ipcRenderer.off(event, handler);
	},
};

contextBridge.exposeInMainWorld('hinUndWeg', api);
