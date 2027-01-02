import { defineTextmodeLibrary } from '@textmode/build';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

const globalName = 'TextmodeExport';

export default defineTextmodeLibrary({
	globalName,
	plugins: [
		cssInjectedByJsPlugin(),
		{
			name: 'textmode-export-umd-globals',
			outputOptions(output) {
				if (output.format !== 'umd') return;

				// Match the UMD wrapper's browser branch before installing legacy aliases.
				return {
					...output,
					footer: `
		(function () {
			if (typeof window === 'undefined' ||
				(typeof exports === 'object' && typeof module !== 'undefined') ||
				(typeof define === 'function' && define.amd)) return;

			if (!('ExportPlugin' in window)) window.ExportPlugin = window.${globalName}.ExportPlugin;
		})();
					`,
				};
			},
		},
	],
});
