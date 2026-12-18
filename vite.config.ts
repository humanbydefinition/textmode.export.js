import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';
import manifest from './package.json' with { type: 'json' };

const entry = fileURLToPath(new URL('./src/index.ts', import.meta.url));

export default defineConfig({
	plugins: [cssInjectedByJsPlugin()],
	resolve: {
		alias: {
			[manifest.name]: entry,
		},
	},
	server: {
		open: '/examples/index.html',
	},
	define: {
		__TEXTMODE_VERSION__: JSON.stringify(manifest.version),
		IS_MINIFIED: 'true',
	},
	build: {
		emptyOutDir: true,
		lib: {
			entry,
		},
		minify: 'terser',
		terserOptions: {
			ecma: 2020,
			compress: {
				drop_debugger: true,
				passes: 2,
			},
			mangle: {
				properties: {
					regex: /^_/,
					keep_quoted: true,
				},
			},
			format: {
				comments: false,
			},
		},
		rolldownOptions: {
			external: ['textmode.js'],
			treeshake: {
				moduleSideEffects: true,
			},
			output: [
				{
					format: 'es',
					entryFileNames: 'textmode.export.esm.js',
				},
				{
					format: 'umd',
					name: 'TextmodeExport',
					entryFileNames: 'textmode.export.umd.js',
					globals: {
						'textmode.js': 'textmode',
					},
				},
			],
		},
	},
});
