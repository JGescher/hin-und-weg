import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Builds the window. See vite.main.config.ts and vite.preload.config.ts for the rest of the application. */
export default defineConfig({
	root: 'src/renderer',
	base: './',
	plugins: [react()],
	build: {
		outDir: '../../dist/renderer',
		emptyOutDir: true,
		target: 'chrome140',
		chunkSizeWarningLimit: 2000,
	},
	test: {
		root: '.',
		include: ['test/**/*.test.ts'],
	},
} as Parameters<typeof defineConfig>[0]);
