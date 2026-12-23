import type { LogLevel } from '../../shared/api';
import { createStore } from './createStore';

export type MessageType = Exclude<LogLevel, 'debug'> | 'notice';

const store = createStore<{ messages: { text: string; type: MessageType }[] }>({ messages: [] });

export const useMessages = () => store.use((state) => state.messages);

export function addMessage(text: string, type: MessageType) {
	store.set({ messages: [...store.get().messages, { text, type }] });
	window.hinUndWeg.log(type === 'notice' ? 'debug' : type, text);
}

export function clearMessages() {
	store.set({ messages: [] });
}
