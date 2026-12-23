// Starts the built application and operates it like a user would.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import electron from 'electron';
import { _electron } from 'playwright-core';

const APP_PATH = path.resolve(import.meta.dirname, '../..');
const SAMPLES = path.join(APP_PATH, 'distdata', fs.readdirSync(path.join(APP_PATH, 'distdata')).find((name) => name.startsWith('Binnenwanderung')));

const listTables = (folder) => fs.readdirSync(folder).filter((name) => name.endsWith('.csv')).map((name) => path.join(folder, name));

/** The federal states of Germany: 21 years and the number of inhabitants */
export const FEDERAL_STATES = {
	shapeFile: path.join(SAMPLES, 'DE_Bundeslaender.shp'),
	idField: 'NUTS_CODE',
	nameField: 'NUTS_NAME',
	tables: listTables(path.join(SAMPLES, 'Binnenwanderungen_ingesamt_2000-2020')),
	population: listTables(path.join(SAMPLES, fs.readdirSync(SAMPLES).find((name) => name.startsWith('Bev')))).filter((name) => name.includes('insgesamt')),
};

/** Settings, logs and saved files are written to a new empty folder. */
export async function startApp() {
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'hin-und-weg-'));
	const sandbox = process.platform === 'linux' ? ['--no-sandbox'] : [];
	const app = await _electron.launch({
		executablePath: electron,
		args: [...sandbox, `--user-data-dir=${path.join(folder, 'electron')}`, APP_PATH],
		cwd: folder,
		// without UTF-8 files with umlauts in their path cannot be selected
		env: { LC_ALL: 'C.UTF-8', ...process.env, HOME: folder, USERPROFILE: folder },
	});
	const page = await app.firstWindow();
	const errors = [];
	page.on('pageerror', (error) => errors.push(String(error)));
	page.on('console', (message) => {
		// there may be no connection to the server of the map tiles
		if (message.type() === 'error' && !message.location().url.includes('geodatenzentrum')) errors.push(message.text());
	});
	await page.locator('.viewswitcher').first().waitFor();

	const select = async (dropdown, label) => {
		await dropdown.click();
		await page.locator('.p-dropdown-panel').getByRole('option', { name: label, exact: true }).click();
		await page.locator('.p-dropdown-panel').waitFor({ state: 'detached' });
	};
	return {
		app,
		page,
		errors,
		folder,
		select,
		close: async () => {
			await app.close();
			fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
		},

		async importShapeFile({ shapeFile, idField, nameField }) {
			await page.locator('input[accept=".shp"]').setInputFiles(shapeFile);
			await page.locator('.status-success').waitFor();
			await select(page.locator('.viewswitcher .p-panel .p-dropdown').nth(0), idField);
			await select(page.locator('.viewswitcher .p-panel .p-dropdown').nth(1), nameField);
		},

		/** Returns the duration in milliseconds. */
		async importTables(tables) {
			const start = performance.now();
			await page.locator('input[accept=".csv"]').setInputFiles(tables);
			await page.waitForFunction((count) => document.querySelectorAll('.p-panel .p-col-12.status-success, .p-panel .status-failure').length >= count, tables.length + 1);
			return performance.now() - start;
		},

		/** Shows a view in the first or another frame. */
		showView: (label, position = 0) => select(page.locator('.viewswitcher').nth(position).locator('.p-dropdown').first(), label),

		clickMenu: (...labels) => app.evaluate(({ Menu }, path) => {
			let menu = Menu.getApplicationMenu();
			let item;
			for (const label of path) {
				item = menu.items.find((other) => other.label === label);
				if (!item) throw new Error(`No menu item ${label} in ${menu.items.map((other) => other.label)}`);
				menu = item.submenu;
			}
			item.click();
		}, labels),
	};
}
