import type { InitOptions } from 'i18next';
import de from './locales/de.json';
import en from './locales/en.json';

/** Used by the menu and by the window */
export const I18N_OPTIONS: InitOptions = {
	resources: { de: { translation: de }, en: { translation: en } },
	lng: 'de',
	fallbackLng: 'en',
	interpolation: { escapeValue: false },
};
