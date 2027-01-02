import { defineDocs } from '@textmode/docs';

export default defineDocs({
	checks: {
		docstrings: ['function', 'method', 'accessor'],
	},
	typedoc: {
		externalSymbolLinkMappings: {
			'textmode.js': {
				TextmodeFont: 'https://code.textmode.art/api/textmode.js/namespaces/fonts/classes/TextmodeFont',
				TextmodeTileset: 'https://code.textmode.art/api/textmode.js/namespaces/fonts/classes/TextmodeTileset',
			},
		},
		categoryOrder: [
			'Core workflow',
			'Canvas capture',
			'GIF export',
			'Video export',
			'Layer data export',
			'JSON document data',
			'JSON frame-sequence export',
			'ZIP frame-sequence export',
			'Overlay',
			'Visibility',
			'Position',
			'Overlay defaults',
			'Output file',
			'Frame capture',
			'Encoding',
			'Progress & cancellation',
			'*',
		],
		defaultCategory: 'Uncategorized',
		intentionallyNotExported: [
			'src/exporters/base/FramePreparation.ts:PrepareExportFrame',
			'src/exporters/video/types.ts:VideoCodec',
		],
	},
});
