import { Column } from 'primereact/column';
import type { ColumnSortEvent } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useView } from '../state/ViewContext';
import { useFormat } from '../useFormat';

type Row = Record<string, unknown>;

/** Names of the database columns in the language of the user */
const COLUMN_LABELS: Record<string, string> = {
	Von: 'themes.from',
	Nach: 'themes.to',
	Wert: 'table.value',
	Jahr: 'table.year',
	RateVon: 'table.rateVon',
	RateNach: 'table.rateNach',
};
const NUMBER_COLUMNS = ['Wert', 'RateVon', 'RateNach'];

/** The values of the current selection */
export function FlowTable() {
	const { flows } = useView();
	return <TableView rows={flows as unknown as Row[]} pageSize={25} />;
}

export default function TableView({ rows, pageSize }: { rows: Row[]; pageSize: number }) {
	const { t } = useTranslation();
	const format = useFormat();
	// filters work on the formatted values that the user sees, sorting on the numbers behind them
	const items = useMemo(() => rows.map((row) => ({
		...Object.fromEntries(Object.entries(row).map(([name, value]) => [name, typeof value === 'number' ? format(value) : value])),
		row,
	})), [rows, format]);
	if (rows.length === 0) return <div>{t('table.noData')}</div>;
	return (
		<DataTable
			value={items} paginator rows={pageSize} filterDisplay="row" emptyMessage={t('table.noData')}
			paginatorTemplate="FirstPageLink PrevPageLink PageLinks CurrentPageReport NextPageLink LastPageLink"
			currentPageReportTemplate={t('table.pageReport')}
		>
			{Object.keys(rows[0]).map((name) => (
				<Column
					key={name} field={name} header={name in COLUMN_LABELS ? t(COLUMN_LABELS[name]) : name}
					sortable sortFunction={typeof rows[0][name] === 'number' ? sortByNumber : undefined}
					filter showFilterMenu={false} filterPlaceholder={t('table.filter')} filterMatchMode={NUMBER_COLUMNS.includes(name) ? 'equals' : 'contains'}
				/>
			))}
		</DataTable>
	);
}

/** Missing values are the smallest ones. */
function sortByNumber({ data, field, order }: ColumnSortEvent) {
	const valueOf = (item: { row: Row }) => {
		const value = item.row[field] as number;
		return Number.isNaN(value) ? -Infinity : value;
	};
	return data.toSorted((a: { row: Row }, b: { row: Row }) => {
		const [left, right] = [valueOf(a), valueOf(b)];
		return left === right ? 0 : (left < right ? -1 : 1) * (order ?? 1);
	});
}
