import type { OfflineMapList } from '../../shared/api';
import { createStore } from './createStore';

const store = createStore<OfflineMapList>({ folder: '', maps: [], missingFiles: [] });

export const useOfflineMaps = () => store.use((state) => state);

/** Reads the list of offline maps again, for example after the user selected another folder. */
export async function loadOfflineMaps() {
	store.set(await window.hinUndWeg.getOfflineMaps());
}
