import type { StartupInfo } from '../../shared/api';
import { mergeSettings } from '../../shared/settings';
import type { SavedSettings, Settings, SettingsSection } from '../../shared/settings';
import { createStore } from './createStore';

export const startupInfo: StartupInfo = await window.hinUndWeg.getStartupInfo();

const store = createStore<{ saved: SavedSettings; current: Settings }>({
	saved: startupInfo.settings,
	current: mergeSettings(startupInfo.settings),
});

export const getSettings = () => store.get().current;
export const useSettings = () => store.use((state) => state.current);

export function changeSettings<Section extends SettingsSection>(section: Section, values: Partial<Settings[Section]>): Promise<void> {
	const saved = { ...store.get().saved, [section]: { ...store.get().saved[section], ...values } };
	store.set({ saved, current: mergeSettings(saved) });
	return window.hinUndWeg.saveSettings(saved);
}
