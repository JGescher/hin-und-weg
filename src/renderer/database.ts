import alasql from 'alasql';
import type MigrationData from '../core/MigrationData';

type Accumulate<Accumulator> = (value: number, accumulator: Accumulator, stage: 1 | 2 | 3) => Accumulator | number;

/** Sum and average that ignore missing values. SQL functions are called for the first row (1), all others (2) and at the end (3). */
const sum: Accumulate<number> = (value, total, stage) => {
	if (stage === 1) return value;
	if (stage === 3 || Number.isNaN(value)) return total;
	return Number.isNaN(total) ? value : total + value;
};
const average: Accumulate<number[]> = (value, values, stage) => {
	if (stage === 3) return values.reduce((total, item) => total + item, 0) / values.length;
	const known = stage === 1 ? [] : values;
	if (!Number.isNaN(value)) known.push(value);
	return known;
};

Object.assign(alasql.aggr, { MYSUM: sum, MYAVG: average });

/** Fills the database for free queries of the user. All other views calculate their values without it. */
export function createDatabase(data: MigrationData): (query: string) => unknown {
	const database = new alasql.Database();
	database.exec('CREATE TABLE matrices (Nach STRING, Von STRING, Jahr STRING, Wert FLOAT, RateVon FLOAT, RateNach FLOAT)');
	database.exec('CREATE TABLE population (Area STRING, Jahr STRING, Wert FLOAT)');
	const tables = database.tables as Record<string, { data: object[] }>;
	tables.matrices.data = data.toMatrixRows();
	tables.population.data = data.toPopulationRows();
	return (query) => database.exec(query);
}
