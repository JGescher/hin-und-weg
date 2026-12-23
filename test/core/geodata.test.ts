import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import Geodata from '../../src/core/Geodata';

const SAMPLES = path.join(import.meta.dirname, '../../distdata');
const folder = path.join(SAMPLES, fs.readdirSync(SAMPLES).find((name) => name.startsWith('Binnenwanderung'))!);
const readBuffer = (name: string) => new Uint8Array(fs.readFileSync(path.join(folder, name))).buffer;

test('reads the federal states and converts them to degrees', async () => {
	const geodata = await Geodata.read({
		shp: readBuffer('DE_Bundeslaender.shp'),
		dbf: readBuffer('DE_Bundeslaender.dbf'),
		prj: fs.readFileSync(path.join(folder, 'DE_Bundeslaender.prj'), 'utf8'),
	});
	expect(geodata.features).toHaveLength(16);
	expect(geodata.fields).toContain('NUTS_NAME');
	expect(geodata.getNames('NUTS_NAME')).toContain('Baden-Württemberg');
	const [[south, west], [north, east]] = geodata.getBounds();
	expect([south, west, north, east].map(Math.round)).toEqual([47, 6, 55, 15]);

	const bavaria = geodata.features.find((feature) => feature.properties!.NUTS_NAME === 'Bayern')!;
	expect(geodata.getCenter(bavaria).map(Math.round)).toEqual([49, 11]);
	expect(geodata.findName('NUTS_CODE', 'NUTS_NAME', bavaria.properties!.NUTS_CODE)).toBe('Bayern');
	expect(geodata.findName('NUTS_CODE', 'NUTS_NAME', 'nowhere')).toBeNull();

	const copy = Geodata.fromJson(JSON.parse(JSON.stringify(geodata.toJson())));
	expect(copy.getBounds()).toEqual(geodata.getBounds());
});
