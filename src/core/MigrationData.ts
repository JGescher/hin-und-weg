import { round3 } from './numbers';

/** One row of the table "matrices" in project files and in the database view. */
export interface MatrixRow {
	Nach: string;
	Von: string;
	Jahr: string;
	Wert: number | null;
	RateVon: number | null;
	RateNach: number | null;
}

/** One row of the table "population" in project files and in the database view. */
export interface PopulationRow {
	Area: string;
	Jahr: string;
	Wert: number | null;
}

/** Which number of a movement is used: the count itself or the count per 1000 inhabitants of origin or destination. */
export type Measure = 'value' | 'rateFrom' | 'rateTo';

/** The movements of one year as a square matrix: rows are origins, columns are destinations. */
interface YearMatrix {
	names: string[];
	/** Area names need not be unique, so one name can stand for several rows and columns. */
	positions: Map<string, number[]>;
	/** Movement from row i to column j is stored at i * names.length + j; NaN means "no value". */
	values: Float64Array;
}

/**
	Holds all imported numbers in memory. It knows nothing about themes or views, see analysis.ts for that.
 */
export default class MigrationData {
	private matrices = new Map<string, YearMatrix>();
	private population = new Map<string, Map<string, number>>();
	private sortedYears: string[] = [];

	public getYears(): string[] {
		return this.sortedYears;
	}

	public isEmpty(): boolean {
		return this.matrices.size === 0;
	}

	public hasPopulation(): boolean {
		return this.population.size > 0;
	}

	public clear() {
		this.matrices.clear();
		this.population.clear();
		this.sortedYears = [];
	}

	/** Stores the matrix of a year and replaces an earlier one of the same year. */
	public setMatrix(year: string, names: string[], values: Float64Array) {
		if (values.length !== names.length * names.length) throw new Error('matrix is not square');
		const positions = new Map<string, number[]>();
		names.forEach((name, index) => {
			const known = positions.get(name);
			if (known) known.push(index);
			else positions.set(name, [index]);
		});
		this.matrices.set(year, { names, positions, values });
		this.sortedYears = [...this.matrices.keys()].sort();
	}

	public setPopulation(area: string, year: string, inhabitants: number) {
		let years = this.population.get(area);
		if (!years) this.population.set(area, (years = new Map()));
		years.set(year, inhabitants);
	}

	/** Inhabitants of an area in a year, NaN if unknown. */
	public getPopulation(area: string, year: string): number {
		return this.population.get(area)?.get(year) ?? Number.NaN;
	}

	/**
		Calls visit for every movement of a year which starts at (direction 'from') or leads to (direction 'to') the area.
	 */
	public forEachPartner(year: string, area: string, direction: 'from' | 'to', measure: Measure, visit: (partner: string, value: number) => void) {
		const matrix = this.matrices.get(year);
		const positions = matrix?.positions.get(area);
		if (!matrix || !positions) return;
		const { names, values } = matrix;
		const size = names.length;
		for (const position of positions) {
			for (let partner = 0; partner < size; partner++) {
				let value = direction === 'from' ? values[position * size + partner] : values[partner * size + position];
				if (measure !== 'value') {
					const isAreaRate = (measure === 'rateFrom') === (direction === 'from');
					value = this.toRate(value, isAreaRate ? area : names[partner], year);
				}
				visit(names[partner], value);
			}
		}
	}

	private toRate(value: number, area: string, year: string): number {
		return round3((value * 1000) / this.getPopulation(area, year));
	}

	/** All movements as database rows. */
	public toMatrixRows(): MatrixRow[] {
		const rows: MatrixRow[] = [];
		for (const [year, { names, values }] of this.matrices) {
			names.forEach((from, i) => {
				names.forEach((to, j) => {
					const value = values[i * names.length + j];
					rows.push({ Nach: to, Von: from, Jahr: year, Wert: value, RateVon: this.toRate(value, from, year), RateNach: this.toRate(value, to, year) });
				});
			});
		}
		return rows;
	}

	public toPopulationRows(): PopulationRow[] {
		const rows: PopulationRow[] = [];
		for (const [area, years] of this.population) {
			for (const [year, inhabitants] of years) rows.push({ Area: area, Jahr: year, Wert: inhabitants });
		}
		return rows;
	}

	/** Replaces everything by the rows of a project file. Missing values (null in JSON) become NaN. */
	public restore(matrixRows: MatrixRow[], populationRows: PopulationRow[]) {
		this.clear();
		const rowsPerYear = new Map<string, MatrixRow[]>();
		for (const row of matrixRows) {
			const rows = rowsPerYear.get(row.Jahr);
			if (rows) rows.push(row);
			else rowsPerYear.set(row.Jahr, [row]);
		}
		for (const [year, rows] of rowsPerYear) this.restoreYear(String(year), rows);
		for (const row of populationRows) this.setPopulation(String(row.Area), String(row.Jahr), row.Wert ?? Number.NaN);
	}

	private restoreYear(year: string, rows: MatrixRow[]) {
		const names: string[] = [];
		const positions = new Map<string, number>();
		const positionOf = (name: string) => {
			let position = positions.get(name);
			if (position === undefined) {
				position = names.push(name) - 1;
				positions.set(name, position);
			}
			return position;
		};
		const cells = rows.map((row) => [positionOf(String(row.Von)), positionOf(String(row.Nach)), row.Wert ?? Number.NaN]);
		const values = new Float64Array(names.length * names.length).fill(Number.NaN);
		for (const [from, to, value] of cells) {
			const cell = from * names.length + to;
			// areas with the same name are merged, as the analyses add them up anyway
			values[cell] = Number.isNaN(values[cell]) ? value : Number.isNaN(value) ? values[cell] : values[cell] + value;
		}
		this.setMatrix(year, names, values);
	}
}
