/**
	A CSV file as exported for hin&weg: the first two rows contain keys and values of the metadata,
	the third row the column headers and all others a row header followed by the values.
 */
export interface DataTable {
	metadata: Record<string, string>;
	columnHeaders: string[];
	rowHeaders: string[];
	/** Always as many cells per row as there are column headers; missing cells are empty. */
	cells: string[][];
}

const METADATA_ROWS = 2;

/** Returns null if the text has no headers. */
export function parseTable(text: string): DataTable | null {
	const rows = text.split(/\r?\n/).filter((line) => line !== '').map((line) => line.split(/[;,:]/));
	if (rows.length <= METADATA_ROWS) return null;
	const [keys, values, headers, ...body] = rows;
	const metadata: Record<string, string> = {};
	keys.forEach((key, index) => {
		if (key) metadata[key] = values[index] ?? '';
	});
	const columnHeaders = headers.slice(1);
	return {
		metadata,
		columnHeaders,
		rowHeaders: body.map((row) => row[0]),
		cells: body.map((row) => columnHeaders.map((_, index) => row[index + 1] ?? '')),
	};
}
