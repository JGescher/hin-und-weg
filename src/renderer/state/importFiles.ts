import i18n from 'i18next';
import { parseTable } from '../../core/csv';
import Geodata from '../../core/Geodata';
import { importTable } from '../../core/importTable';
import { addMessage } from './messages';
import { changeProject, getProject, updateData } from './project';
import type { TableFile } from './project';

const t = (key: string) => i18n.t(key);

export async function importShapeFile(files: File[]) {
	if (files.length !== 1) return addMessage(t('importView.shpError'), 'error');
	const [file] = files;
	if (!file.name.endsWith('.shp')) return addMessage(t('importView.file') + file.name + t('importView.notShp'), 'error');
	try {
		const geodata = await Geodata.read(await window.hinUndWeg.readShapeFile(file));
		changeProject({ geodata, shapeFileName: file.name });
		addMessage(t('importView.shp3') + file.name + t('importView.shpLoaded2'), 'success');
	} catch (error) {
		addMessage(t('importView.shpProblem1') + file.name + t('importView.shpProblem2') + error, 'error');
	}
}

export async function importTableFiles(files: File[]) {
	const newFiles: { file: File; path: string }[] = [];
	for (const file of files) {
		const path = window.hinUndWeg.getPath(file);
		if (getProject().tableFiles.some((loaded) => loaded.path === path && loaded.status !== 'failure')) {
			addMessage(t('importView.csv') + path + t('importView.csvRepetition'), 'error');
		} else {
			newFiles.push({ file, path });
		}
	}
	if (newFiles.length === 0) return;
	// failed files disappear from the list as soon as the user tries it again
	const loadedFiles = getProject().tableFiles.filter((file) => file.status !== 'failure');
	const show = (tableFiles: TableFile[]) => changeProject({ tableFiles: [...tableFiles, ...loadedFiles] });
	show(newFiles.map(({ path }) => ({ path, status: 'running', message: '' })));

	const texts = await Promise.all(newFiles.map(({ file }) => file.text()));
	const results = newFiles.map(({ path }, index) => importText(path, texts[index]));
	show(results);
	updateData();
	addSummary(getProject().tableFiles);
}

function importText(path: string, text: string): TableFile {
	const { geodata, idField, nameField, data } = getProject();
	if (!geodata || !idField || !nameField) return { path, status: 'failure', message: '' };
	const areas = { count: geodata.features.length, findName: (id: string) => geodata.findName(idField, nameField, id) };
	const result = importTable(parseTable(text), areas, data, t);
	if ('error' in result) return { path, status: 'failure', message: result.error };
	return { path, status: 'success', message: t('importView.fileLoaded') };
}

function addSummary(files: TableFile[]) {
	const failed = files.filter((file) => file.status === 'failure').length;
	const succeeded = files.length - failed;
	let summary = t('importView.tabledata1');
	if (succeeded > 0) summary += t('importView.tabledata2') + succeeded + t('importView.tabledata3');
	if (failed > 0) summary += failed + t('importView.tabledata4');
	addMessage(summary, failed === 0 ? 'success' : succeeded === 0 ? 'error' : 'warning');
}
