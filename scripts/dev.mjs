// Starts the application with a development server, so that changes of the window are visible immediately.
import { spawn } from 'node:child_process';
import electron from 'electron';
import { build, createServer } from 'vite';

const server = await createServer({ configFile: 'vite.config.ts' });
await server.listen();
await build({ configFile: 'vite.main.config.ts' });
await build({ configFile: 'vite.preload.config.ts' });

const app = spawn(electron, ['.'], {
	stdio: 'inherit',
	env: { ...process.env, VITE_DEV_SERVER_URL: server.resolvedUrls.local[0] },
});
app.on('exit', async (code) => {
	await server.close();
	process.exit(code ?? 0);
});
