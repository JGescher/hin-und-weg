import { app, BrowserWindow, shell } from 'electron';
import i18n from 'i18next';
import path from 'node:path';
import { I18N_OPTIONS } from '../shared/translations';
import { registerIpcHandlers } from './ipc';
import { log } from './log';
import { createMenu } from './menu';

function createWindow() {
	const window = new BrowserWindow({
		height: 960,
		width: 1400,
		title: `hin&weg ${app.getVersion()}`,
		icon: path.join(app.getAppPath(), 'assets', 'huw-logo_32.png'),
		webPreferences: {
			preload: path.join(import.meta.dirname, '../preload/preload.cjs'),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
		},
	});
	// the window shows nothing but the application itself, links open in the browser of the user
	window.webContents.setWindowOpenHandler(({ url }) => {
		if (/^https?:/.test(url)) shell.openExternal(url);
		return { action: 'deny' };
	});
	window.webContents.on('will-navigate', (event) => event.preventDefault());
	createMenu(window);

	if (process.env.VITE_DEV_SERVER_URL) window.loadURL(process.env.VITE_DEV_SERVER_URL);
	else window.loadFile(path.join(import.meta.dirname, '../renderer/index.html'));
}

app.on('window-all-closed', () => app.quit());

// Electron only gets ready after this module has been evaluated, so it must not wait here.
app.whenReady().then(async () => {
	await i18n.init(I18N_OPTIONS);
	registerIpcHandlers();
	createWindow();
	log('debug', 'Started hin&weg application');
});
