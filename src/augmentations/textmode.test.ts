import { describe, expectTypeOf, it } from 'vitest';
import type { Textmodifier } from 'textmode.js';
import type { TextmodeExportAPI } from '../types.js';
import type { ZIPExportOptions } from '../exporters/zip/index.js';
import type { ExportDefaultsPatch, SVGExportOptions, SVGExportTarget } from '../index.js';
import './textmode.js';

describe('textmode.js type augmentation', () => {
	it('adds the export API to Textmodifier', () => {
		expectTypeOf<Textmodifier>().toMatchTypeOf<TextmodeExportAPI>();
		expectTypeOf<Textmodifier['saveCanvas']>().toEqualTypeOf<TextmodeExportAPI['saveCanvas']>();
		expectTypeOf<Textmodifier['exportOverlay']>().toEqualTypeOf<TextmodeExportAPI['exportOverlay']>();
		expectTypeOf<Textmodifier['saveZip']>().toEqualTypeOf<TextmodeExportAPI['saveZip']>();
		expectTypeOf<Textmodifier['toZipBlob']>().toEqualTypeOf<TextmodeExportAPI['toZipBlob']>();
		expectTypeOf<Textmodifier['toJSONSequenceBlob']>().toEqualTypeOf<TextmodeExportAPI['toJSONSequenceBlob']>();
		expectTypeOf<Textmodifier['saveJSONSequence']>().toEqualTypeOf<TextmodeExportAPI['saveJSONSequence']>();
	});

	it('discriminates ZIP frame options by format', () => {
		const png: ZIPExportOptions = { format: 'png', frameOptions: { scale: 2 } };
		const svg: ZIPExportOptions = { format: 'svg', frameOptions: { drawMode: 'stroke', strokeWidth: 1.5 } };
		const selectedSVG: ZIPExportOptions = { format: 'svg', frameOptions: { target: 'selected' } };
		const defaultSVG: SVGExportOptions = { target: 'all', background: 'layer' };
		const selectedTarget: SVGExportTarget = 'selected';
		const defaults: ExportDefaultsPatch = { svg: { target: 'all' } };
		expectTypeOf<Textmodifier['toSVG']>().toEqualTypeOf<(options?: SVGExportOptions) => string>();
		expectTypeOf<Textmodifier['saveSVG']>().toEqualTypeOf<(options?: SVGExportOptions) => void>();
		expectTypeOf(defaultSVG.target).toEqualTypeOf<SVGExportTarget | undefined>();
		expectTypeOf(defaults.svg?.target).toEqualTypeOf<SVGExportTarget | undefined>();
		// @ts-expect-error SVG frames do not accept raster scale controls.
		const mismatched: ZIPExportOptions = { format: 'svg', frameOptions: { scale: 2 } };
		// @ts-expect-error SVG targets only accept selected or all.
		const invalidTarget: SVGExportOptions = { target: 'visible' };
		// @ts-expect-error Animated containers cannot be ZIP frame formats.
		const animated: ZIPExportOptions = { format: 'gif' };
		// @ts-expect-error JSON sequences are exported as a document, not ZIP frames.
		const json: ZIPExportOptions = { format: 'json' };
		expectTypeOf(png).toMatchTypeOf<ZIPExportOptions>();
		expectTypeOf(svg).toMatchTypeOf<ZIPExportOptions>();
		expectTypeOf(selectedSVG).toMatchTypeOf<ZIPExportOptions>();
		void selectedTarget;
		void mismatched;
		void invalidTarget;
		void animated;
		void json;
	});
});
