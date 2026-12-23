import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../core/numbers';

/** Formats numbers in the language of the user interface. */
export function useFormat(): (value: number) => string {
	const { i18n } = useTranslation();
	return useCallback((value: number) => formatNumber(value, i18n.language), [i18n.language]);
}
