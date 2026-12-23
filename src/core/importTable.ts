import type { DataTable } from './csv';
import type MigrationData from './MigrationData';

export type Translate = (key: string) => string;

/** What the import needs to know about the geodata */
export interface AreaLookup {
	count: number;
	/** Null if there is no area with this identifier */
	findName: (id: string) => string | null;
}

export type ImportResult = { type: 'movement' | 'population' } | { error: string };

/** Checks a table and stores its numbers. Nothing is stored if there is any problem. */
export function importTable(table: DataTable | null, areas: AreaLookup, data: MigrationData, t: Translate): ImportResult {
	if (!table) return { error: t('importView.metadaten.missing') };
	const error = checkMetadata(table.metadata, t);
	if (error) return { error };
	const isMovement = table.metadata.type === 'movement';
	const errors = isMovement ? checkMovement(table, areas, t) : checkRows(table, areas, t, 'importView.rowsNumber');
	// if there are several problems, the last one has always been the one that is shown
	if (errors.length > 0) return { error: errors[errors.length - 1] };
	if (isMovement) storeMovement(table, areas, data);
	else storePopulation(table, areas, data);
	return { type: isMovement ? 'movement' : 'population' };
}

function checkMetadata(metadata: Record<string, string>, t: Translate): string | null {
	const text = (key: string) => t('importView.metadaten.' + key);
	const { type, begin, end, timeunit, time } = metadata;
	if (!type) return text('noType');
	if (type === 'population') {
		if (!begin) return text('noBegin');
		if (!end) return text('noEnd');
		return null;
	}
	if (type === 'movement') {
		if (!timeunit) return text('noTimeUnit');
		if (!time) return text('noTime');
		if (timeunit !== 'year') return text('unknownTimeUnit') + timeunit + text('unknownTimeUnit2');
		return null;
	}
	return text('unknownType') + type + text('unknownType2');
}

function checkRows({ rowHeaders }: DataTable, areas: AreaLookup, t: Translate, countMessage: string): string[] {
	const errors: string[] = [];
	if (rowHeaders.length !== areas.count) errors.push(`${t(countMessage + '1')}${rowHeaders.length}${t(countMessage + '2')}${areas.count})`);
	rowHeaders.forEach((id, index) => {
		if (areas.findName(id) === null) errors.push(t('importView.indexCheck1') + id + t('importView.indexCheck2') + (index + 4) + t('importView.indexCheck3'));
	});
	return errors;
}

function checkMovement(table: DataTable, areas: AreaLookup, t: Translate): string[] {
	const { metadata, columnHeaders, rowHeaders } = table;
	const errors: string[] = [];
	if (!/^[1-9]\d{3}$/.test(metadata.time)) errors.push("'" + metadata.time + t('importView.notYear'));
	if (columnHeaders.length !== rowHeaders.length) errors.push(t('importView.numberRowsColumns'));
	else {
		columnHeaders.forEach((id, index) => {
			if (id !== rowHeaders[index]) errors.push(t('importView.indexRowsColumns1') + id + t('importView.indexRowsColumns2') + rowHeaders[index] + t('importView.indexRowsColumns3'));
		});
	}
	if (columnHeaders.length !== areas.count) errors.push(`${t('importView.columnsGeodata1')}${columnHeaders.length}${t('importView.columnsGeodata2')}${areas.count})`);
	columnHeaders.forEach((id, index) => {
		if (areas.findName(id) === null) errors.push(t('importView.indexCheck1') + id + t('importView.indexCheck4') + (index + 2) + t('importView.indexCheck3'));
	});
	return [...errors, ...checkRows(table, areas, t, 'importView.rowsGeodata')];
}

function storeMovement({ metadata, rowHeaders, cells }: DataTable, areas: AreaLookup, data: MigrationData) {
	const names = rowHeaders.map((id) => areas.findName(id)!);
	const values = new Float64Array(names.length * names.length);
	cells.forEach((row, from) => row.forEach((cell, to) => (values[from * names.length + to] = parseInt(cell, 10))));
	data.setMatrix(metadata.time, names, values);
}

function storePopulation({ columnHeaders, rowHeaders, cells }: DataTable, areas: AreaLookup, data: MigrationData) {
	rowHeaders.forEach((id, row) => {
		columnHeaders.forEach((year, column) => data.setPopulation(areas.findName(id)!, year, parseInt(cells[row][column], 10)));
	});
}
