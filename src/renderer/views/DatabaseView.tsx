import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createDatabase } from '../database';
import { useProject } from '../state/project';
import TableView from './TableView';

/** The columns have German names, but may be used in English, too. */
const ENGLISH_COLUMNS: [RegExp, string][] = [
	[/\bRate From\b/g, 'RateVon'],
	[/\bRate To\b/g, 'RateNach'],
	[/\bYear\b/g, 'Jahr'],
	[/\bValue\b/g, 'Wert'],
	[/\bFrom\b/g, 'Von'],
	[/\bTo\b/g, 'Nach'],
];

export default function DatabaseView() {
	const { t } = useTranslation();
	const data = useProject((state) => state.data);
	const dataVersion = useProject((state) => state.dataVersion);
	const [text, setText] = useState('SELECT * FROM matrices;');
	const [query, setQuery] = useState(text);

	// data is changed in place, which is indicated by dataVersion
	const execute = useMemo(() => createDatabase(data), [data, dataVersion]);
	const { rows, error } = useMemo(() => {
		try {
			const result = execute(query);
			return { rows: Array.isArray(result) ? result : [], error: '' };
		} catch (exception) {
			return { rows: [], error: String(exception) };
		}
	}, [execute, query]);

	const run = () => setQuery(ENGLISH_COLUMNS.reduce((sql, [english, german]) => sql.replace(english, german), text));
	return (
		<div className="p-grid p-justify-around">
			<div className="p-col-12">{t('table.queryResult')}</div>
			<div className="p-col-12"><TableView key={query} rows={rows} pageSize={20} /></div>
			<div className="p-col-12">{t('table.query')}</div>
			<div className="p-col-12">
				<InputTextarea className="p-col-12" rows={5} value={text} onChange={(event) => setText(event.target.value)} autoResize />
			</div>
			<div className="p-col-2"><Button label={t('table.execute')} onClick={run} /></div>
			<div className="p-col-12 error-text">{error}</div>
			<div className="p-col-12">{t('table.NaN')}</div>
		</div>
	);
}
