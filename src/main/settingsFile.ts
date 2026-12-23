import { app } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { SavedSettings } from '../shared/settings';
import { log } from './log';

function getPath(): string {
	if (process.platform === 'darwin') return path.join(os.homedir(), `.hin&weg-${app.getVersion()}`);
	return path.resolve('.hin&weg');
}

export function loadSettings(): SavedSettings {
	try {
		return JSON.parse(fs.readFileSync(getPath(), 'utf8'));
	} catch (error) {
		log('debug', `Could not load file ${getPath()}: ${error}`);
		return {};
	}
}

export function saveSettings(settings: SavedSettings) {
	try {
		fs.writeFileSync(getPath(), JSON.stringify(settings), 'utf8');
	} catch (error) {
		log('error', `Could not write file ${getPath()}: ${error}`);
	}
}
