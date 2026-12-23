import { beforeEach, describe, expect, test } from 'vitest';
import { parseTable } from '../../src/core/csv';
import { importTable } from '../../src/core/importTable';
import MigrationData from '../../src/core/MigrationData';
import de from '../../src/shared/locales/de.json';

const NAMES: Record<string, string> = { '01': 'Nord', '02': 'Süd' };
const areas = { count: 2, findName: (id: string) => NAMES[id] ?? null };
const translate = (key: string) => key.split('.').reduce<any>((object, part) => object[part], de);
const MOVEMENT = 'type;timeunit;time\nmovement;year;2020\n;01;02\n01;5;7\n02;x;9\n';
const POPULATION = 'type;begin;end\npopulation;2019;2020\n;2019;2020\n01;1000;2000\n02;500;NaN\n';

let data: MigrationData;
beforeEach(() => {
	data = new MigrationData();
});
const load = (text: string) => importTable(parseTable(text), areas, data, translate);

test('imports movements, unknown values stay unknown', () => {
	expect(load(MOVEMENT)).toEqual({ type: 'movement' });
	expect(data.getYears()).toEqual(['2020']);
	expect(data.toMatrixRows()).toEqual(expect.arrayContaining([
		expect.objectContaining({ Von: 'Nord', Nach: 'Süd', Jahr: '2020', Wert: 7 }),
		expect.objectContaining({ Von: 'Süd', Nach: 'Nord', Jahr: '2020', Wert: Number.NaN }),
	]));
});

test('calculates rates no matter which file comes first', () => {
	load(POPULATION);
	load(MOVEMENT);
	const rows = data.toMatrixRows();
	data = new MigrationData();
	load(MOVEMENT);
	load(POPULATION);
	expect(data.toMatrixRows()).toEqual(rows);
	expect(rows).toContainEqual(expect.objectContaining({ Von: 'Nord', Nach: 'Süd', RateVon: 3.5 }));
});

test('loading a year again replaces its values', () => {
	load(MOVEMENT);
	load(MOVEMENT.replace('01;5;7', '01;5;8'));
	const values = data.toMatrixRows().filter((row) => row.Von === 'Nord' && row.Nach === 'Süd').map((row) => row.Wert);
	expect(values).toEqual([8]);
});

describe('reports problems and does not store anything', () => {
	test.each([
		['empty file', '', 'Metadaten'],
		['no type', MOVEMENT.replace('type;', 'kind;'), 'type'],
		['unknown type', MOVEMENT.replace('movement', 'birds'), 'birds'],
		['no time', MOVEMENT.replace('2020', ''), 'time'],
		['unknown unit', MOVEMENT.replace('year', 'month'), 'month'],
		['not a year', MOVEMENT.replace('2020', '20'), "'20"],
		['unknown area', MOVEMENT.replaceAll('02', '03').replace('2003', '2020'), '03'],
		['different order', MOVEMENT.replace(';01;02', ';02;01'), '01'],
		['missing row', MOVEMENT.replace('02;x;9\n', ''), '1'],
		['population without begin', POPULATION.replace('begin', 'start'), 'begin'],
	])('%s', (_, text, message) => {
		const result = load(text);
		expect(result).toHaveProperty('error');
		expect((result as { error: string }).error).toContain(message);
		expect(data.isEmpty()).toBe(true);
	});
});
