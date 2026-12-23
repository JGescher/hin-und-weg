import { Panel } from 'primereact/panel';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import FileInput from '../controls/FileInput';
import Select, { toOptions } from '../controls/Select';
import { importShapeFile, importTableFiles } from '../state/importFiles';
import { changeProject, selectNameField, useProject } from '../state/project';
import type { TableFile } from '../state/project';

export default function ImportView() {
	const { t } = useTranslation();
	const { geodata, idField, nameField, tableFiles } = useProject((state) => state);
	const fields = toOptions(geodata?.fields ?? []);
	const isComplete = geodata !== null && nameField !== null && idField !== null && geodata.fields.includes(idField);
	return (
		<>
			<Panel header={t('importView.geodata')}>
				<div className="p-grid p-justify-around">
					<ShapeFile />
					<div className="p-col-3">{t('importView.idSelect')}</div>
					<Select
						className="p-col-3" style={{}} value={idField} options={fields} disabled={!geodata}
						placeholder={t('importView.idColumn')} onChange={(field) => changeProject({ idField: field })}
					/>
					<div className="p-col-3">{t('importView.nameAttrSelect')}</div>
					<Select
						className="p-col-3" style={{}} value={nameField} options={fields} disabled={!geodata}
						placeholder={t('importView.nameColumn')} onChange={selectNameField}
					/>
				</div>
			</Panel>
			{isComplete && (
				<Panel header={t('importView.tableData')}>
					<div className="p-grid">
						<div className="p-col-12">
							<FileInput label={t('importView.addTableData')} accept=".csv" multiple onSelect={importTableFiles} />
						</div>
						{tableFiles.map((file, index) => <TableStatus key={index} {...file} />)}
					</div>
				</Panel>
			)}
		</>
	);
}

function ShapeFile() {
	const { t } = useTranslation();
	const [loading, setLoading] = useState<string | null>(null);
	const hasGeodata = useProject((state) => state.geodata !== null);
	const shapeFileName = useProject((state) => state.shapeFileName);
	const load = async ([file]: File[]) => {
		setLoading(file.name);
		await importShapeFile(file);
		setLoading(null);
	};
	if (hasGeodata) return <div className="p-col-12 status-success">{t('importView.shp')} {shapeFileName} {t('importView.shpLoaded')}</div>;
	return (
		<div className="p-col-12">
			<FileInput label={t('importView.ShpButton')} accept=".shp" onSelect={load} />
			{loading && <div className="status-progress">{t('importView.shp2') + loading + t('importView.shpLoading')}</div>}
		</div>
	);
}

function TableStatus({ path, status, message }: TableFile) {
	const { t } = useTranslation();
	if (status === 'success') return <div className="p-col-12 status-success">✓ {path} {t('importView.success')}</div>;
	if (status === 'failure') return <div className="p-col-12 status-failure">✗ {t('importView.loading')} {path} {t('importView.failed')} {message}.</div>;
	return <div className="p-col-12 status-progress">↺ {path} {t('importView.loading2')}…</div>;
}
