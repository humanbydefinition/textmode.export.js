/**
 * @packageDocumentation
 *
 * Export finished textmode.js artworks without leaving the sketch.
 *
 * ## Choose an output
 *
 * Use **canvas capture** for the composited result on screen: PNG, JPEG, and
 * WebP stills include compositing, filters, shaders, and post-processing; GIF
 * and video also capture deterministic frame sequences.
 * Use **layer data export** when the artwork should stay editable or machine
 * readable: TXT reads one selected layer, while SVG and JSON can represent
 * multiple layers. SVG includes all managed layers by default, and JSON can
 * describe either the selected layer or the full stack.
 *
 * Start with {@link ExportPlugin}, then call the methods on
 * {@link TextmodeExportAPI} or control the built-in export overlay through
 * {@link ExportOverlayController}. For recipes and format trade-offs, read
 * the [Exporting guide](/docs/exporting).
 *
 * @categoryDescription Core workflow
 * Install the plugin and find the operations it adds to the sketch.
 *
 * @categoryDescription Canvas capture
 * Choose the image format, scale and filename for a still.
 *
 * @categoryDescription GIF export
 * Set GIF timing, repetition and progress callbacks.
 *
 * @categoryDescription Video export
 * Choose a container, encoding policy and destination, then track progress.
 *
 * @categoryDescription Layer data export
 * Select layers and configure text or vector output.
 *
 * @categoryDescription JSON document data
 * Describe the layer stack, color representation and glyph sources.
 *
 * @categoryDescription JSON frame-sequence export
 * Configure a sequence in one JSON document and handle progress or errors.
 *
 * @categoryDescription ZIP frame-sequence export
 * Choose a frame format and handle archive progress or errors.
 *
 * @categoryDescription Overlay
 * Show the export controls and place them on screen.
 *
 * @categoryDescription Overlay defaults
 * Choose the initial format and settings for the export controls.
 *
 * @showCategories
 */

import type { TextmodePlugin, TextmodePluginContext } from 'textmode.js';
import './augmentations';
import { EXPORT_API_METHOD_KEYS, TextmodeExportController } from './runtime/TextmodeExportController';
import packageJson from '../package.json' with { type: 'json' };

// Re-export all types for consumers
export type {
	ExportDefaults,
	ExportDefaultsPatch,
	ExportOverlayPosition,
	ExportOverlayPositionInput,
	GIFOverlayDefaults,
	ImageOverlayDefaults,
	JSONOverlayDefaults,
	SVGOverlayDefaults,
	TXTOverlayDefaults,
	VideoOverlayDefaults,
} from './types';
export type { TextmodeExportAPI, ExportOverlayController } from './types';
export type { ImageExportOptions } from './exporters/image';
export type { SVGExportOptions, SVGExportTarget } from './exporters/svg';
export type { TXTExportOptions } from './exporters/txt';
export { JSONSequenceExportError } from './exporters/json';
export type {
	JSONSequenceExportOptions,
	JSONSequenceExportProgress,
	JSONSequenceExportErrorCode,
} from './exporters/json';
export type { JSONExportTarget, JSONExportColorMode, JSONExportOptions } from './exporters/json';
export type { GIFExportOptions, GIFExportProgress } from './exporters/gif';
export { ZIPExportError } from './exporters/zip';
export type {
	ZIPCaptureOptions,
	ZIPExportErrorCode,
	ZIPExportOptions,
	ZIPExportProgress,
	ZIPExportState,
	ZIPFrameFormat,
	ZIPFrameOptionsMap,
} from './exporters/zip';
export type {
	VideoBitrateMode,
	VideoExportFormat,
	VideoExportOptions,
	VideoExportPhase,
	VideoExportProgress,
	VideoHardwareAcceleration,
	VideoQuality,
	VideoQualityLevel,
	VideoSaveDestination,
	VideoRecordingState,
} from './exporters/video';
export type { LayerExportOptions } from './exporters/base';

/**
 * Install the export plugin on a textmode.js sketch.
 *
 * The plugin adds the {@link TextmodeExportAPI} methods and the
 * `t.exportOverlay` controls to that sketch.
 *
 * @example
 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
 *
 * @category Core workflow
 */
export const ExportPlugin: TextmodePlugin = {
	name: packageJson.name,

	/**
	 * Installs the export plugin into a Textmodifier instance
	 *
	 * @param textmodifier - The Textmodifier instance
	 * @param api - The plugin API
	 * @returns A cleanup function that releases the mounted overlay and its post-draw subscription.
	 */
	install(textmodifier, api: TextmodePluginContext): () => void {
		const controller = new TextmodeExportController(textmodifier, (callback) => api.on('postDraw', callback));
		try {
			for (const key of EXPORT_API_METHOD_KEYS) {
				api.defineExtension('textmodifier', key, {
					value: controller.api[key],
				});
			}
			api.defineExtension('textmodifier', 'exportOverlay', {
				get: () => controller.api.exportOverlay,
			});
		} catch (error) {
			controller.dispose();
			throw error;
		}

		return () => controller.dispose();
	},
};

export { getFontReference } from './exporters/json/font-reference';
export {
	getTilesetReference,
	getGlyphSourceReference,
	isTilesetAtlas,
	type GlyphSourceReference,
} from './exporters/json/tileset-reference';

// The classic UMD build exposes legacy aliases. Module imports use named exports.
