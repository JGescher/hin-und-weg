import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

/** Builds the main process of Electron. */
export default defineConfig({
	build: {
		outDir: 'dist/main',
		emptyOutDir: true,
		target: 'node22',
		minify: false,
		lib: { entry: 'src/main/main.ts', formats: ['es'], fileName: 'main' },
		rollupOptions: { external: ['electron', ...builtinModules, /^node:/] },
	},
});
