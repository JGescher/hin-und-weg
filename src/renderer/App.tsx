import html2canvas from 'html2canvas';
import i18n from 'i18next';
import 'leaflet/dist/leaflet.css';
import 'primeflex/primeflex.css';
import 'primeicons/primeicons.css';
import { PrimeReactProvider } from 'primereact/api';
import { Panel } from 'primereact/panel';
import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { initReactI18next } from 'react-i18next';
import { I18N_OPTIONS } from '../shared/translations';
import { changeProject, openProjectFile, toProjectFile } from './state/project';
import { startupInfo } from './state/settings';
import './start.css';
import Dashboard from './views/Dashboard';

const api = window.hinUndWeg;

export function renderApp(element: HTMLElement) {
	i18n.use(initReactI18next).init(I18N_OPTIONS);
	document.title = `hin&weg ${startupInfo.version}`;
	createRoot(element).render(
		<PrimeReactProvider>
			<App />
		</PrimeReactProvider>,
	);
}

function App() {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const removeListeners = [
			api.onMenu('language-changed', (language) => i18n.changeLanguage(language)),
			api.onMenu('dashboard', (layout) => changeProject({ layout })),
			api.onMenu('project-open', (content) => openProjectFile(JSON.parse(content))),
			api.onMenu('project-save', () => api.saveProject(JSON.stringify(toProjectFile()))),
			api.onMenu('export-image', (format) => exportImage(ref.current!, format)),
		];
		return () => removeListeners.forEach((remove) => remove());
	}, []);
	return (
		<div ref={ref}>
			<Panel className="app">
				<Dashboard />
			</Panel>
		</div>
	);
}

async function exportImage(element: HTMLElement, format: 'png' | 'jpeg') {
	const canvas = await html2canvas(element, { useCORS: true, logging: false, onclone: replaceTransforms });
	const now = new Date();
	const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
	const link = document.createElement('a');
	link.href = canvas.toDataURL(`image/${format}`);
	link.download = `hin&weg-${startupInfo.version}-${date}.${format === 'png' ? 'png' : 'jpg'}`;
	link.click();
}

/** html2canvas would shift the layers of the map twice, as their transformation is also part of the drawing itself. */
function replaceTransforms(clone: Document) {
	for (const svg of clone.querySelectorAll<SVGSVGElement>('.leaflet-pane > svg')) {
		const { e, f } = new DOMMatrix(svg.style.transform);
		Object.assign(svg.style, { transform: 'none', left: `${e}px`, top: `${f}px` });
	}
}
