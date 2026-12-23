import { app } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { LogLevel } from '../shared/api';

const folder = path.join(os.homedir(), 'hin&weg-logs');
const file = path.join(folder, `${new Date().toISOString().replaceAll(':', '.')}.txt`);

export function log(level: LogLevel, message: string) {
	if (level === 'debug' && app.isPackaged) return;
	console.log(message);
	fs.promises.mkdir(folder, { recursive: true })
		.then(() => fs.promises.appendFile(file, message + '\n', 'utf8'))
		.catch((error) => console.error('Could not write log file:', error));
}
