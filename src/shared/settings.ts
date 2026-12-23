/** Default settings. The settings file of the user has the same structure and only contains changed values. */
export interface Settings {
	global: { style: string };
	map: { offlinePath: string; offlineConfigFile: string; legendPlacement: 'top' | 'bottom' };
	/** Nine colours per scheme without the leading #. */
	'user-color-schemes': Record<string, string[]>;
	'user-colors': {
		'neutral-color': string;
		'missing-color': string;
		'arrow-positive-color': string;
		'arrow-negative-color': string;
	};
	/** Class boundaries of the user. The input fields deliver strings. */
	classification: { positive: (number | string)[]; negative: (number | string)[] };
}

export type SettingsSection = keyof Settings;
/** Content of the settings file */
export type SavedSettings = { [Section in SettingsSection]?: Partial<Settings[Section]> };

const USER_SCHEME = ['cc8844', 'bb8855', 'aa8866', '998877', '888888', '778899', '6688aa', '5588bb', '4488cc'];
export const USER_COLOR_SCHEMES = ['scheme1', 'scheme2', 'scheme3', 'scheme4', 'scheme5', 'scheme6'];

export const DEFAULT_SETTINGS: Settings = {
	global: { style: 'rhea' },
	map: { offlinePath: '', offlineConfigFile: 'offlineMaps.txt', legendPlacement: 'bottom' },
	'user-color-schemes': Object.fromEntries(USER_COLOR_SCHEMES.map((name) => [name, USER_SCHEME])),
	'user-colors': {
		'neutral-color': 'f7f7f7',
		'missing-color': '7f7f7f',
		'arrow-positive-color': '0432ff',
		'arrow-negative-color': 'ff0000',
	},
	classification: { positive: [1, 2, 3, 4, 5, 6, 7, 8, 9], negative: [-1, -2, -3, -4, -5, -6, -7, -8, -9] },
};

export function mergeSettings(saved: SavedSettings): Settings {
	const sections = Object.entries(DEFAULT_SETTINGS).map(([name, defaults]) => [name, { ...defaults, ...saved[name as SettingsSection] }]);
	return Object.fromEntries(sections) as Settings;
}
