import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { FEDERAL_STATES, startApp } from './driver.mjs';

/** Saved by hin&weg 2.1.0 before it was rewritten, with simplified shapes: net migration of Baden-Württemberg from 2018 to 2020, bars above the map */
const OLD_PROJECT = path.join(import.meta.dirname, '../fixtures/project-2.1.0.json');
/** Number of frames per layout */
const LAYOUTS = {
	'oben 1 unten 1': 2, 'links 1 rechts 1': 2, 'oben 1 unten 2': 3, 'oben 2 unten 1': 3, 'links 1 rechts 2': 3, '3× vertikal': 3, 'Viertel': 4, 'Vergleich': 2, 'Einzelansicht': 1,
};
/** Something that is only visible if the view works */
const VIEWS = {
	'Karte': '.leaflet-areas-pane path',
	'Tabelle': '.p-datatable-tbody tr',
	'Balkendiagramm': '.chart.bars .bar',
	'Sankey-Diagramm': '.chart.sankey .node',
	'Chord-Diagramm': '.chart.chord .ribbons path',
	'Zeitreihen': '.chart.timeline .year',
	'Indexwert': '.chart.index circle',
	'Statistiken': '.chart.histogram rect',
	'Datenbank': 'textarea',
	'Einstellungen': '.color-input',
	'Systeminformationen': 'table',
	'ProjektInfo': 'h3',
};

let app;
let page;
before(async () => {
	app = await startApp();
	page = app.page;
	page.setDefaultTimeout(5000);
	await app.importShapeFile(FEDERAL_STATES);
	await app.importTables([...FEDERAL_STATES.tables, ...FEDERAL_STATES.population]);
	await page.getByRole('button', { name: 'alle' }).click();
});
after(() => app?.close());
afterEach(() => {
	assert.deepEqual(app.errors.splice(0), [], 'errors in the window');
});

const radio = (name) => page.getByRole('radio', { name, exact: true });
const checkbox = (name) => page.getByRole('checkbox', { name, exact: true });
const bar = (name) => page.locator('.chart.bars .bar', { hasText: name }).locator('text:not(.name)');
const answerDialog = (method, answer) => app.app.evaluate(({ dialog }, [name, value]) => { dialog[name] = () => value; }, [method, answer]);

test('imports all sample files', async () => {
	assert.equal(await page.locator('.status-failure').count(), 0);
	assert.equal(await page.locator('.p-col-12.status-success').count(), 1 + FEDERAL_STATES.tables.length + FEDERAL_STATES.population.length);
});

for (const theme of ['Von', 'Nach', 'Saldi']) {
	test(`shows all views for ${theme}, absolute and as rate`, async () => {
		await radio(theme).click();
		for (const processing of ['Wanderungsrate', 'Anzahl Umzüge']) {
			await radio(processing).click();
			for (const [view, content] of Object.entries(VIEWS)) {
				await app.showView(view);
				await page.locator('.viewswitcher').locator(content).first().waitFor({ state: 'attached' });
			}
		}
	});
}

test('shows the same numbers as the previous version', async () => {
	await radio('Von').click();
	await app.showView('Balkendiagramm');
	assert.equal(await bar('Bayern').textContent(), '753268');
	await checkbox('2001').click();
	assert.equal(await bar('Bayern').textContent(), '721411');
	await checkbox('2001').click();
	await checkbox('Kein NaN').click();
	assert.equal(await page.locator('.chart.bars .bar').count(), 15);
});

test('map: labels, arrows and selection by click', async () => {
	await app.showView('Karte');
	await radio('Namen anzeigen').click();
	assert.equal(await page.locator('.area-label', { hasText: 'Thüringen' }).count(), 1);
	await radio('IDs anzeigen').click();
	assert.equal(await page.locator('.area-label', { hasText: /^DE2$/ }).count(), 1);
	await radio('Anzahl der Umzüge anzeigen').click();
	assert.equal(await page.locator('.area-label', { hasText: '753268' }).count(), 1);
	await radio('Bewegung visualisieren').click();
	assert.equal(await page.locator('path[marker-end]').count(), 15);
	// arrows would be in front of the areas
	await radio('Beschriftungen ausschalten').click();
	await page.locator('.leaflet-areas-pane path').nth(1).click();
	await page.getByText('Legende für Wegzüge von Bayern').waitFor();
	await app.select(page.locator('.selectionstab .p-dropdown').first(), 'Baden-Württemberg');
});

test('map: offline background', async () => {
	await app.select(page.locator('.viewswitcher .p-dropdown').nth(1), 'Stuttgart');
	await page.locator('.leaflet-offlineMap-pane img').waitFor({ state: 'attached' });
});

test('SQL queries in the database view', async () => {
	await app.showView('Datenbank');
	await page.locator('textarea').fill("SELECT Jahr, MYSUM(Wert) AS Summe FROM matrices WHERE Von = 'Bayern' GROUP BY Jahr");
	await page.getByRole('button', { name: 'ausführen' }).click();
	await page.getByRole('columnheader', { name: 'Summe' }).waitFor();
});

test('all layouts of the menu', async () => {
	for (const [name, count] of Object.entries(LAYOUTS)) {
		await app.clickMenu('Ansichten', name);
		await page.waitForFunction((expected) => document.querySelectorAll('.viewswitcher').length === expected, count);
	}
});

test('changes the language', async () => {
	await app.clickMenu('Sprachen', 'English');
	await page.getByText('Reference Area', { exact: true }).waitFor();
	// the names of the menu items are English now
	await app.clickMenu('Languages', 'German');
	await page.getByText('Bezugsfläche', { exact: true }).waitFor();
});

test('exports an image', async () => {
	await app.showView('Balkendiagramm');
	const file = path.join(app.folder, 'export.png');
	await app.app.evaluate(({ session }, savePath) => {
		session.defaultSession.once('will-download', (_, item) => {
			item.setSavePath(savePath);
			globalThis.download = new Promise((resolve) => item.once('done', (__, state) => resolve({ state, name: item.getFilename() })));
		});
	}, file);
	await app.clickMenu('Anwendung', 'Export', 'PNG');
	await waitUntil(() => app.app.evaluate(() => Boolean(globalThis.download)));
	const { state, name } = await app.app.evaluate(() => globalThis.download);
	assert.equal(state, 'completed');
	assert.match(name, /^hin&weg-.*\.png$/);
	assert.ok(fs.statSync(file).size > 20000);
});

test('opens projects of the previous version', async () => {
	await answerDialog('showOpenDialogSync', [OLD_PROJECT]);
	await app.clickMenu('Anwendung', 'Projekt öffnen');
	await page.waitForFunction(() => document.querySelectorAll('.viewswitcher').length === 2);
	assert.equal(await page.locator('.chart.balance .bar').count(), 16);
	assert.equal(await page.locator('.leaflet-areas-pane path').count(), 16);
	assert.equal(await radio('Saldi').isChecked(), true);
	assert.equal(await checkbox('2018').isChecked(), true);
	const project = JSON.parse(fs.readFileSync(OLD_PROJECT, 'utf8'));
	const sum = (from, to) => project.appdata.db.matrices.filter((row) => row.Von === from && row.Nach === to).reduce((total, row) => total + row.Wert, 0);
	const expected = sum('Bayern', 'Baden-Württemberg') - sum('Baden-Württemberg', 'Bayern');
	assert.equal(await bar('Bayern').textContent(), String(expected));
});

test('saves a project and opens it again', async () => {
	const file = path.join(app.folder, 'project.json');
	await answerDialog('showSaveDialogSync', file);
	await answerDialog('showOpenDialogSync', [file]);
	const bars = page.locator('.chart.bars');
	const before = await bars.innerHTML();
	await app.clickMenu('Anwendung', 'Projekt speichern');
	await waitUntil(() => fs.existsSync(file) && fs.readFileSync(file, 'utf8').endsWith('}'));
	const [saved, old] = [file, OLD_PROJECT].map((name) => JSON.parse(fs.readFileSync(name, 'utf8')));
	assert.deepEqual(Object.keys(saved.basedata0).sort(), Object.keys(old.basedata0).sort());
	assert.deepEqual(saved.baseview0, old.baseview0);

	await radio('Von').click();
	await app.clickMenu('Anwendung', 'Projekt öffnen');
	await page.locator('.chart.balance').waitFor();
	assert.equal(await bars.innerHTML(), before);
});

test('keeps the settings', async () => {
	await app.clickMenu('Einstellungen', 'Einstellungen');
	await page.getByRole('tab', { name: 'Styles' }).click();
	await app.select(page.locator('.labeled-row .p-dropdown').last(), 'Nova Dark');
	const file = process.platform === 'darwin' ? fs.readdirSync(app.folder).find((name) => name.startsWith('.hin&weg-')) : '.hin&weg';
	await waitUntil(() => JSON.parse(fs.readFileSync(path.join(app.folder, file), 'utf8')).global.style === 'nova-dark');
});

async function waitUntil(condition) {
	for (let i = 0; i < 100; i++) {
		if (await condition()) return;
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error(`Timeout while waiting for ${condition}`);
}
