import type { HinUndWegApi } from '../shared/api';

declare global {
	interface Window {
		hinUndWeg: HinUndWegApi;
	}
}
