/**
 * @packageDocumentation
 *
 * Export finished textmode.js artworks without leaving the sketch.
 *
 * ## Choose an output
 *
 * Use **canvas capture** for the rendered image on screen: PNG, JPEG, WebP,
 * GIF, and video preserve compositing, filters, shaders, and post-processing.
 * Use **layer data export** when the artwork should stay editable or machine
 * readable: TXT reads the selected layer, SVG includes all managed layers by
 * default, and JSON can describe either the selected layer or the full stack.
 *
 * Start with {@link ExportPlugin}, then call the helpers added to your sketch
 * or use the built-in export overlay. For recipes and format trade-offs, read
 * the [Exporting guide](/docs/exporting).
 *
 * @categoryDescription Workflow
 * Install the plugin and use the export helpers added to a textmode.js sketch.
 *
 * @categoryDescription Canvas capture
 * Export a still image from the rendered canvas.
 *
 * @categoryDescription GIF export
 * Capture deterministic frames and encode an animated GIF.
 *
 * @categoryDescription Video export
 * Capture deterministic frames and encode MP4 or WebM video with Mediabunny.
 *
 * @categoryDescription JSON frame-sequence export
 * Capture deterministic frames as a single JSON document.
 *
 * @categoryDescription ZIP frame-sequence export
 * Capture deterministic PNG, JPEG, WebP, SVG, or TXT frames in a code-only ZIP archive.
 *
 * @categoryDescription Layer data export
 * Export selected-layer text as TXT or selected-layer or full-stack vector data as SVG.
 *
 * @categoryDescription JSON document data
 * Export selected-layer or full-stack document data as JSON.
 *
 * @categoryDescription Overlay
 * Configure and control the built-in export overlay.
 *
 * @showCategories
 */

import type { TextmodePlugin, TextmodePluginContext } from 'textmode.js';
import './augmentations/index.js';
import { EXPORT_API_METHOD_KEYS, TextmodeExportController } from './runtime/TextmodeExportController.js';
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
} from './types.js';
export type { TextmodeExportAPI, ExportOverlayController } from './types.js';
export type { ImageExportOptions } from './exporters/image/index.js';
export type { SVGExportOptions, SVGExportTarget } from './exporters/svg/index.js';
export type { TXTExportOptions } from './exporters/txt/index.js';
export { JSONSequenceExportError } from './exporters/json/index.js';
export type {
	JSONSequenceExportOptions,
	JSONSequenceExportProgress,
	JSONSequenceExportErrorCode,
} from './exporters/json/index.js';
export type { JSONExportTarget, JSONExportColorMode, JSONExportOptions } from './exporters/json/index.js';
export type { GIFExportOptions, GIFExportProgress } from './exporters/gif/index.js';
export { ZIPExportError } from './exporters/zip/index.js';
export type {
	ZIPCaptureOptions,
	ZIPExportErrorCode,
	ZIPExportOptions,
	ZIPExportProgress,
	ZIPExportState,
	ZIPFrameFormat,
	ZIPFrameOptionsMap,
} from './exporters/zip/index.js';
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
} from './exporters/video/index.js';
export type { LayerExportOptions } from './exporters/base/index.js';

/**
 * Default export plugin instance for the standard textmode.js workflow.
 *
 * @example
 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
 *
 * @category Workflow
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/variables/ExportPlugin | ExportPlugin API reference}
 */
export const ExportPlugin: TextmodePlugin = {
	name: packageJson.name,

	/**
	 * Installs the export plugin into a Textmodifier instance
	 *
	 * @param textmodifier The Textmodifier instance
	 * @param api The plugin API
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

export { getFontReference } from './exporters/json/font-reference.js';
export {
	getTilesetReference,
	getGlyphSourceReference,
	isTilesetAtlas,
	type GlyphSourceReference,
} from './exporters/json/tileset-reference.js';

// No browser globals are installed at import time: importing this package must not
// overwrite properties owned by the host page. Browser consumers use the UMD
// bundle global namespace or named ESM imports instead.
