import { getSettings } from './state/settings';

/** The names in the settings are those of older PrimeReact versions. */
const THEMES: Record<string, () => Promise<unknown>> = {
	'luna-amber': () => import('primereact/resources/themes/luna-amber/theme.css'),
	'luna-blue': () => import('primereact/resources/themes/luna-blue/theme.css'),
	'luna-green': () => import('primereact/resources/themes/luna-green/theme.css'),
	'luna-pink': () => import('primereact/resources/themes/luna-pink/theme.css'),
	'nova-colored': () => import('primereact/resources/themes/nova-accent/theme.css'),
	'nova-dark': () => import('primereact/resources/themes/nova-alt/theme.css'),
	'nova-light': () => import('primereact/resources/themes/nova/theme.css'),
	'rhea': () => import('primereact/resources/themes/rhea/theme.css'),
};

// The theme has to be loaded first, so that the style sheet of the application can adjust it.
await (THEMES[getSettings().global.style] ?? THEMES['nova-light'])();
const { renderApp } = await import('./App');
renderApp(document.getElementById('root')!);
