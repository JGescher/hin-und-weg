import { startupInfo } from '../state/settings';

export default function SystemInfo() {
	const { version, isDevelopment, system } = startupInfo;
	const rows = {
		'hin&weg Version': version,
		'NodeJS Version': system.node,
		'Chrome Version': system.chrome,
		'Electron Version': system.electron,
		'Plattform': system.platform,
		'Konfigurationsprofil': isDevelopment ? 'development' : 'production',
	};
	return (
		<table>
			<tbody>
				{Object.entries(rows).map(([name, value]) => (
					<tr key={name}>
						<th align="right">{name}:</th>
						<td>{value}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}
