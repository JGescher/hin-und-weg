import { BrowserWindow, dialog, Menu, shell } from 'electron';
import type { MenuItemConstructorOptions } from 'electron';
import i18n from 'i18next';
import fs from 'node:fs';
import type { Language, MenuEvents } from '../shared/api';
import { log } from './log';

const WEBSITE = 'https://hin-und-weg.online/';

let projectPath: string | undefined;
/** Views become available when there are data for them. Kept here because the menu is rebuilt for another language. */
const enabledItems = new Set<string>();

export function enableMenuItems(ids: string[]) {
	for (const id of ids) {
		enabledItems.add(id);
		const item = Menu.getApplicationMenu()?.getMenuItemById(id);
		if (item) item.enabled = true;
	}
}

export function saveProject(content: string) {
	if (!projectPath) return;
	try {
		fs.writeFileSync(projectPath, content, 'utf8');
	} catch (error) {
		log('error', `Could not write file ${projectPath}: ${error}`);
		dialog.showErrorBox(i18n.t('project.save-dialog'), String(error));
	}
	projectPath = undefined;
}

export function createMenu(window: BrowserWindow) {
	const t = (key: string) => i18n.t(key);
	const send = <Event extends keyof MenuEvents>(event: Event, value: MenuEvents[Event]) => window.webContents.send(event, value);
	const separator: MenuItemConstructorOptions = { type: 'separator' };

	const dashboard = (label: string, layout: string): MenuItemConstructorOptions => ({ label: t(label), click: () => send('dashboard', layout) });
	const view = (label: string, id: string): MenuItemConstructorOptions => ({
		id,
		label: t(label),
		enabled: enabledItems.has(id),
		click: () => send('viewswitcher', id),
	});
	const language = (label: string, code: Language): MenuItemConstructorOptions => ({
		label: t(label),
		type: 'radio',
		checked: i18n.language === code,
		click: async () => {
			await i18n.changeLanguage(code);
			createMenu(window);
			send('language-changed', code);
		},
	});

	const openProject = () => {
		const paths = dialog.showOpenDialogSync(window, { title: t('project.open-dialog'), properties: ['openFile'] });
		if (!paths) return;
		try {
			send('project-open', fs.readFileSync(paths[0], 'utf8'));
		} catch (error) {
			log('error', `Could not load file ${paths[0]}: ${error}`);
			dialog.showErrorBox(t('project.open-dialog'), String(error));
		}
	};
	const chooseProjectFile = () => {
		projectPath = dialog.showSaveDialogSync(window, { title: t('project.save-dialog'), properties: ['showOverwriteConfirmation'] });
		if (projectPath) send('project-save', undefined);
	};

	Menu.setApplicationMenu(Menu.buildFromTemplate([
		{
			label: t('menu.file'),
			submenu: [
				{ label: t('menu.open'), click: openProject },
				{ label: t('menu.save'), click: chooseProjectFile },
				{ label: t('menu.import'), enabled: false },
				{
					label: t('menu.export'),
					submenu: [
						{ label: t('menu.png'), click: () => send('export-image', 'png') },
						{ label: t('menu.jpeg'), click: () => send('export-image', 'jpeg') },
					],
				},
				separator,
				{ label: t('menu.zoomIn'), accelerator: process.platform === 'darwin' ? 'CommandOrControl+Plus' : 'CommandOrControl+L', role: 'zoomIn' },
				{ label: t('menu.zoomOut'), role: 'zoomOut' },
				{ label: t('menu.zoomReset'), role: 'resetZoom' },
				separator,
				{ label: t('menu.print'), click: () => window.webContents.print({ landscape: true }) },
				separator,
				{ label: t('menu.quit'), role: 'quit' },
			],
		},
		{
			label: t('menu.views'),
			submenu: [
				dashboard('menu.singleView', 's1'),
				dashboard('menu.1up1down', 't1b1'),
				dashboard('menu.1left1right', 'l1r1'),
				dashboard('menu.1up2down', 't1b2'),
				dashboard('menu.2up1down', 't2b1'),
				dashboard('menu.1left2right', 'l1r2'),
				dashboard('menu.3vertical', 'v3'),
				dashboard('menu.4Views', 'l2r2'),
				dashboard('menu.comparison', 'cls1rs1'),
			],
		},
		{
			label: t('menu.visualizations'),
			submenu: [
				view('menu.map', 'map'),
				view('menu.table', 'table'),
				view('menu.timeline', 'd3-timeline'),
				{
					label: t('menu.diagrams'),
					submenu: [view('menu.chord', 'd3-chord'), view('menu.sankey', 'd3-sankey'), view('menu.barchart', 'd3-bar')],
				},
			],
		},
		{
			label: t('menu.analysis'),
			submenu: [view('menu.statistics', 'statistics'), view('menu.indexVal', 'index')],
		},
		{
			label: t('menu.languages'),
			submenu: [language('menu.german', 'de'), language('menu.english', 'en')],
		},
		{
			label: t('menu.settings'),
			submenu: [
				{
					label: t('menu.settings'),
					click: () => {
						send('dashboard', 's1');
						send('viewswitcher', 'settings');
					},
				},
			],
		},
		{
			label: t('menu.help'),
			submenu: [
				{ label: t('menu.website'), click: () => shell.openExternal(WEBSITE) },
				{ label: t('menu.doc'), enabled: false },
				{ label: t('menu.tutorials'), enabled: false },
				{ label: t('menu.contextHelp'), enabled: false },
				separator,
				view('menu.projectInfo', 'projektinfo'),
				view('menu.systemInfo', 'systeminfo'),
			],
		},
	]));
}
