import logo from '../../../assets/blue_huwlogo.png';
import { useProject } from '../state/project';
import { ViewProvider } from '../state/ViewContext';
import Messages from './Messages';
import Selections from './Selections';
import ViewSwitcher from './ViewSwitcher';

/** Width of the views, twelve per row. A list in a list is a column with views one below the other. */
const LAYOUTS: Record<string, (number | number[])[]> = {
	s1: [12],
	t1b1: [12, 12],
	l1r1: [6, 6],
	t1b2: [12, 6, 6],
	t2b1: [6, 6, 12],
	l1r2: [6, [6, 6]],
	v3: [4, 4, 4],
	l2r2: [6, 6, 6, 6],
};

export default function Dashboard() {
	const layout = useProject((state) => state.layout);
	if (layout !== 'cls1rs1') return <ViewProvider key={0} id={0}><SelectedViews layout={layout} selectionColumns={2} /></ViewProvider>;
	return (
		<div className="p-grid">
			{[1, 2].map((id) => (
				<div key={id} className="p-col-6">
					<ViewProvider id={id}><SelectedViews layout="s1" selectionColumns={4} /></ViewProvider>
				</div>
			))}
		</div>
	);
}

/** Views that all show the same selection */
function SelectedViews({ layout, selectionColumns }: { layout: string; selectionColumns: number }) {
	return (
		<div className="p-grid">
			<div className="p-col-12">
				<Messages />
			</div>
			<div className={`p-col-${selectionColumns} noprint`}>
				<img src={logo} alt="hin&amp;weg" />
				<Selections />
			</div>
			<div className={`p-col-${12 - selectionColumns}`}>
				<Layout columns={LAYOUTS[layout] ?? LAYOUTS.s1} />
			</div>
		</div>
	);
}

function Layout({ columns }: { columns: (number | number[])[] }) {
	let position = 0;
	return (
		<div className="p-grid">
			{columns.map((column, index) => (
				typeof column === 'number'
					? <div key={index} className={`p-col-${column} pb`}><ViewSwitcher position={++position} /></div>
					: (
						<div key={index} className="p-col-6">
							{column.map(() => <div key={++position} className="p-col-12 pb"><ViewSwitcher position={position} /></div>)}
						</div>
					)
			))}
		</div>
	);
}
