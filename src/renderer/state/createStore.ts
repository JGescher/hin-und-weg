import { useSyncExternalStore } from 'react';

export interface Store<State> {
	get(): State;
	/** Merges the changes into the state and renders all components that use a changed part. */
	set(changes: Partial<State>): void;
	/** The selected part has to be the same object as long as it did not change. */
	use<Part>(select: (state: State) => Part): Part;
}

export function createStore<State extends object>(initial: State): Store<State> {
	let state = initial;
	const listeners = new Set<() => void>();
	const subscribe = (listener: () => void) => {
		listeners.add(listener);
		return () => listeners.delete(listener);
	};
	return {
		get: () => state,
		set: (changes) => {
			state = { ...state, ...changes };
			listeners.forEach((listener) => listener());
		},
		use: (select) => useSyncExternalStore(subscribe, () => select(state)),
	};
}
