import { defineConfig } from 'vite';

/** Builds the bridge between window and main process. Sandboxed windows only accept CommonJS. */
export default defineConfig({
	build: {
		outDir: 'dist/preload',
		emptyOutDir: true,
		target: 'chrome140',
		minify: false,
		lib: { entry: 'src/preload/preload.ts', formats: ['cjs'], fileName: () => 'preload.cjs' },
		rollupOptions: { external: ['electron'] },
	},
});
