import type { ImageExportOptions } from './exporters/image/index.js';
import type { TXTExportOptions } from './exporters/txt/index.js';
import type { SVGExportOptions } from './exporters/svg/index.js';
import type { GIFExportOptions } from './exporters/gif/index.js';
import type { VideoExportOptions } from './exporters/video/index.js';
import type { JSONExportOptions } from './exporters/json/index.js';
import type { JSONSequenceExportOptions } from './exporters/json/index.js';
import type { TextmodeDocumentJSON } from '@textmode/document';
import type { ZIPExportOptions } from './exporters/zip/index.js';

/**
 * Default TXT export fields controlled by the export overlay.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/TXTOverlayDefaults | TXTOverlayDefaults API reference}
 */
export type TXTOverlayDefaults = Pick<TXTExportOptions, 'preserveTrailingSpaces' | 'emptyCharacter'>;

/**
 * Default JSON export fields controlled by the export overlay. JSON exports
 * include all layers by default.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/JSONOverlayDefaults | JSONOverlayDefaults API reference}
 */
export type JSONOverlayDefaults = Pick<JSONExportOptions, 'target' | 'pretty' | 'includeMetadata' | 'colorMode'>;

/**
 * Default image export fields controlled by the export overlay.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/ImageOverlayDefaults | ImageOverlayDefaults API reference}
 */
export type ImageOverlayDefaults = Pick<ImageExportOptions, 'format' | 'scale'>;

/**
 * Default SVG export fields controlled by the export overlay. The curated
 * target is `'all'`; `resetDefaults('svg')` restores that value. Set
 * `target: 'selected'` to keep the legacy single-layer SVG in the overlay.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/SVGOverlayDefaults | SVGOverlayDefaults API reference}
 */
export type SVGOverlayDefaults = Pick<
	SVGExportOptions,
	'target' | 'includeBackgroundRectangles' | 'drawMode' | 'strokeWidth'
>;

/**
 * Default GIF export fields controlled by the export overlay.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/GIFOverlayDefaults | GIFOverlayDefaults API reference}
 */
export type GIFOverlayDefaults = Pick<GIFExportOptions, 'frameCount' | 'frameRate' | 'scale' | 'repeat'>;

/**
 * Default video export fields controlled by the export overlay.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/VideoOverlayDefaults | VideoOverlayDefaults API reference}
 */
export type VideoOverlayDefaults = Pick<
	VideoExportOptions,
	'format' | 'frameCount' | 'frameRate' | 'quality' | 'hardwareAcceleration' | 'keyFrameInterval' | 'transparent'
>;

/**
 * Per-format default options used to seed the overlay UI inputs at mount time
 * and after a {@link ExportOverlayController.resetDefaults} call.
 *
 * Each sub-object contains the library-chosen defaults for the fields that
 * the overlay exposes.  Top-level `format` controls which export format is
 * selected in the overlay. You can read and override them at runtime via
 * {@link ExportOverlayController.getDefaults} and
 * {@link ExportOverlayController.setDefaults}.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/ExportDefaults | ExportDefaults API reference}
 */
export type ExportDefaults = {
	/**
	 * Export format selected by default in the overlay.
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/ExportDefaults#format | ExportDefaults.format API reference}
	 */
	format: 'txt' | 'json' | 'image' | 'gif' | 'video' | 'svg';
	txt: TXTOverlayDefaults;
	json: JSONOverlayDefaults;
	image: ImageOverlayDefaults;
	svg: SVGOverlayDefaults;
	gif: GIFOverlayDefaults;
	video: VideoOverlayDefaults;
};

/**
 * Partial patch accepted by {@link ExportOverlayController.setDefaults}.
 *
 * Every supplied per-format sub-object is deep-merged into the corresponding
 * format's curated defaults. Top-level `format` changes the overlay's selected
 * format. Omitted keys keep their current value.
 *
 * @category Overlay
 *
 * @example
 * ```ts
 * t.exportOverlay.setDefaults({ format: 'image', image: { scale: 2 }, gif: { frameRate: 30 } });
 * ```
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/ExportDefaultsPatch | ExportDefaultsPatch API reference}
 */
export type ExportDefaultsPatch = {
	format?: ExportDefaults['format'];
} & {
	[K in Exclude<keyof ExportDefaults, 'format'>]?: Partial<ExportDefaults[K]>;
};

/**
 * Current canvas-relative placement state for the export overlay UI.
 *
 * `auto` means the overlay is using the library default offset from the
 * textmode canvas. `custom` means the user or runtime API has moved it.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayPosition | ExportOverlayPosition API reference}
 */
export interface ExportOverlayPosition {
	mode: 'auto' | 'custom';
	offsetX: number;
	offsetY: number;
}

/**
 * Canvas-relative placement coordinates for the export overlay UI.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayPositionInput | ExportOverlayPositionInput API reference}
 */
export interface ExportOverlayPositionInput {
	offsetX: number;
	offsetY: number;
}

/**
 * Controller for managing the export overlay UI visibility at runtime.
 *
 * @category Overlay
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController | ExportOverlayController API reference}
 */
export interface ExportOverlayController {
	/**
	 * Shows the export overlay UI.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#show | ExportOverlayController.show API reference}
	 */
	show(): void;

	/**
	 * Hides the export overlay UI.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#hide | ExportOverlayController.hide API reference}
	 */
	hide(): void;

	/**
	 * Toggles the export overlay UI visibility.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#toggle | ExportOverlayController.toggle API reference}
	 */
	toggle(): void;

	/**
	 * Checks if the export overlay is currently visible.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#isvisible | ExportOverlayController.isVisible API reference}
	 */
	isVisible(): boolean;

	/**
	 * Restores the export overlay to its default canvas-relative placement and
	 * clears any remembered placement.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#resetposition | ExportOverlayController.resetPosition API reference}
	 */
	resetPosition(): void;

	/**
	 * Reads the current export overlay placement.
	 *
	 * @returns The current canvas-relative overlay placement state.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#getposition | ExportOverlayController.getPosition API reference}
	 */
	getPosition(): Readonly<ExportOverlayPosition>;

	/**
	 * Moves the export overlay to a custom canvas-relative placement and
	 * remembers that placement for future sessions on the same origin.
	 *
	 * @param position Canvas-relative overlay offsets in CSS pixels.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#setposition | ExportOverlayController.setPosition API reference}
	 */
	setPosition(position: ExportOverlayPositionInput): void;

	/**
	 * Override the curated overlay defaults at runtime.
	 *
	 * Merges the supplied patch into the internal defaults store. Per-format
	 * option patches are pushed into mounted blades; top-level `format` updates
	 * the overlay's selected export format immediately.
	 *
	 * @param patch Partial defaults to merge per format.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/defaults/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#setdefaults | ExportOverlayController.setDefaults API reference}
	 */
	setDefaults(patch: ExportDefaultsPatch): void;

	/**
	 * Read the current effective defaults for every format.
	 *
	 * The returned object reflects the library's curated defaults merged
	 * with any runtime overrides applied via {@link setDefaults}.
	 *
	 * @returns The current per-format defaults.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/defaults/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#getdefaults | ExportOverlayController.getDefaults API reference}
	 */
	getDefaults(): Readonly<ExportDefaults>;

	/**
	 * Restore one or all formats to the library's curated defaults.
	 *
	 * If a format is specified, only that format is reset; otherwise all
	 * formats are restored.
	 *
	 * @param format Optional format to reset. Omit to reset all.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/defaults/sketch.js}
	 *
	 * @example
	 * ```ts
	 * // Reset image defaults
	 * t.exportOverlay.resetDefaults('image');
	 *
	 * // Reset the overlay's selected default export format
	 * t.exportOverlay.resetDefaults('format');
	 *
	 * // Reset all formats
	 * t.exportOverlay.resetDefaults();
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/ExportOverlayController#resetdefaults | ExportOverlayController.resetDefaults API reference}
	 */
	resetDefaults(format?: keyof ExportDefaults): void;
}

/**
 * Runtime export helpers that `ExportPlugin` attaches to the `Textmodifier` instance.
 *
 * @category Workflow
 *
 * @example
 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI | TextmodeExportAPI API reference}
 */
export interface TextmodeExportAPI {
	/**
	 * Controller for managing the export overlay UI visibility at runtime.
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#exportoverlay | TextmodeExportAPI.exportOverlay API reference}
	 *
	 * @category Overlay
	 */
	exportOverlay: ExportOverlayController;

	/**
	 * Saves the current canvas content to an image file *(`'png'` by default)*.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savecanvas | TextmodeExportAPI.saveCanvas API reference}
	 *
	 * @category Canvas capture
	 */
	saveCanvas(options?: ImageExportOptions): Promise<void>;

	/**
	 * Generates the current canvas as an image blob without downloading it.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#toimageblob | TextmodeExportAPI.toImageBlob API reference}
	 *
	 * @category Canvas capture
	 */
	toImageBlob(options?: ImageExportOptions): Promise<Blob>;

	/**
	 * Copies the current canvas to the user's clipboard as an image.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#copycanvas | TextmodeExportAPI.copyCanvas API reference}
	 *
	 * @category Canvas capture
	 */
	copyCanvas(options?: ImageExportOptions): Promise<void>;

	/**
	 * Downloads all managed layers as an SVG file by default.
	 * Pass `target: 'selected'` to keep the legacy single-layer output. In that mode,
	 * `layer` selects the layer and defaults to the base layer. SVG export requires
	 * every exported layer to use a `TextmodeFont`; tileset layers cause an error.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/svgExport/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savesvg | TextmodeExportAPI.saveSVG API reference}
	 *
	 * @category Layer data export
	 */
	saveSVG(options?: SVGExportOptions): void;

	/**
	 * Downloads the selected layer's text content as a plain-text file.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savestrings | TextmodeExportAPI.saveStrings API reference}
	 *
	 * @category Layer data export
	 */
	saveStrings(options?: TXTExportOptions): void;

	/**
	 * Generates SVG markup for all managed layers by default.
	 * Pass `target: 'selected'` to keep the legacy single-layer output. In that mode,
	 * `layer` selects the layer and defaults to the base layer. SVG export requires
	 * every exported layer to use a `TextmodeFont`; tileset layers cause an error.
	 *
	 * @param options Export options.
	 * @returns The SVG content representing the artwork.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/svgExport/sketch.js}
	 *
	 * @example
	 * ```ts
	 * const svg = t.toSVG({ drawMode: 'stroke', strokeWidth: 1.5 });
	 * const selected = t.toSVG({ target: 'selected', layer: detailLayer });
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tosvg | TextmodeExportAPI.toSVG API reference}
	 *
	 * @category Layer data export
	 */
	toSVG(options?: SVGExportOptions): string;

	/**
	 * Produces the selected layer's text content as a string.
	 *
	 * @param options Export options.
	 * @returns The textual representation of the artwork.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tostring | TextmodeExportAPI.toString API reference}
	 *
	 * @category Layer data export
	 */
	toString(options?: TXTExportOptions): string;

	/**
	 * Produces a v4 document with a nonempty frames array. The full layer stack
	 * is included by default. Selected layers retain their visibility, opacity,
	 * blending, transforms, and any explicit layer names from textmode.js.
	 *
	 * @param options Export options.
	 * @returns The JSON document representing the selected layer or layer stack.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonDocument/sketch.js}
	 *
	 * @example
	 * ```ts
	 * const layer = t.toJSON({ target: 'selected', layer: t.layers.base, colorMode: 'hex', includeMetadata: true });
	 * const stack = t.toJSON(); // The full layer stack is the default.
	 * console.log(layer.frames[0].layers[0].grid, stack.frames[0].layers[0].name, stack.formatVersion); // 4.2.0
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tojson | TextmodeExportAPI.toJSON API reference}
	 *
	 * @category JSON document data
	 */
	toJSON(options?: JSONExportOptions): TextmodeDocumentJSON;

	/**
	 * Produces the full layer stack as a v4 JSON document string by default.
	 *
	 * @param options Export options.
	 * @returns Serialized JSON string for the selected layer or layer stack.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonDocument/sketch.js}
	 *
	 * @example
	 * ```ts
	 * const json = t.toJSONString({ target: 'selected', layer: t.layers.base, pretty: false, colorMode: 'hex' });
	 * const stackJson = t.toJSONString(); // The full layer stack is the default.
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tojsonstring | TextmodeExportAPI.toJSONString API reference}
	 *
	 * @category JSON document data
	 */
	toJSONString(options?: JSONExportOptions): string;

	/**
	 * Downloads the full layer stack as a v4 JSON document by default.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonDocument/sketch.js}
	 *
	 * @example
	 * ```ts
	 * t.saveJSON({ filename: 'frame', target: 'selected', layer: t.layers.base, pretty: true });
	 * t.saveJSON({ filename: 'stack' }); // The full layer stack is the default.
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savejson | TextmodeExportAPI.saveJSON API reference}
	 *
	 * @category JSON document data
	 */
	saveJSON(options?: JSONExportOptions): void;

	/**
	 * Capture a fixed-rate sequence as one JSON blob.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonSequence/sketch.js}
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tojsonsequenceblob | TextmodeExportAPI.toJSONSequenceBlob API reference}
	 *
	 * @category JSON frame-sequence export
	 */
	toJSONSequenceBlob(options?: JSONSequenceExportOptions): Promise<Blob>;

	/**
	 * Capture and download a fixed-rate JSON sequence.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonSequence/sketch.js}
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savejsonsequence | TextmodeExportAPI.saveJSONSequence API reference}
	 *
	 * @category JSON frame-sequence export
	 */
	saveJSONSequence(options?: JSONSequenceExportOptions): Promise<void>;

	/**
	 * Records an animated GIF and saves it to disk.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/gifExport/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savegif | TextmodeExportAPI.saveGIF API reference}
	 *
	 * @category GIF export
	 */
	saveGIF(options?: GIFExportOptions): Promise<void>;

	/**
	 * Generates an animated GIF blob without downloading it.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/gifExport/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#togifblob | TextmodeExportAPI.toGIFBlob API reference}
	 *
	 * @category GIF export
	 */
	toGIFBlob(options?: GIFExportOptions): Promise<Blob>;

	/**
	 * Captures a video and saves it to disk *(`'mp4'` by default)*.
	 *
	 * @param options Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/videoExport/sketch.js}
	 *
	 * @example
	 * ```ts
	 * // Mediabunny's qualitative quality levels produce content-dependent file sizes.
	 * await t.saveVideo({
	 *     format: 'webm',
	 *     quality: 'very-high',
	 *     frameCount: 240,
	 *     frameRate: 60,
	 *     filename: 'high-quality-capture',
	 * });
	 *
	 * // Request a target bitrate and rate-control mode.
	 * await t.saveVideo({
	 *     quality: { bitrate: 8_000_000, bitrateMode: 'variable' },
	 *     frameCount: 240,
	 *     frameRate: 60,
	 *     filename: 'target-bitrate-capture',
	 * });
	 *
	 * // Stream directly to a user-selected file when the browser supports it.
	 * await t.saveVideo({
	 *     destination: 'file-system',
	 *     quality: 'high',
	 *     frameCount: 240,
	 *     frameRate: 60,
	 * });
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savevideo | TextmodeExportAPI.saveVideo API reference}
	 *
	 * @category Video export
	 */
	saveVideo(options?: VideoExportOptions): Promise<void>;

	/**
	 * Generates an in-memory video blob without downloading it.
	 *
	 * `destination` is only used by {@link saveVideo}; this method always buffers and returns a `Blob`.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/videoExport/sketch.js}
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tovideoblob | TextmodeExportAPI.toVideoBlob API reference}
	 *
	 * @category Video export
	 */
	toVideoBlob(options?: VideoExportOptions): Promise<Blob>;

	/**
	 * Captures and downloads a deterministic frame sequence as a ZIP archive.
	 *
	 * The archive contains a versioned manifest followed by one-based, zero-padded frame files. ZIP export is available
	 * through code only and does not appear in the export overlay.
	 *
	 * @param options Required archive format, deterministic capture controls, and per-frame exporter options.
	 * @returns A promise that resolves after the archive download is initiated.
	 * @throws {Error} When validation, capture, serialization, archive writing, or download fails.
	 *
	 * @category ZIP frame-sequence export
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/zipSequence/sketch.js}
	 *
	 * @example
	 * ```ts
	 * await t.saveZip({
	 *     format: 'png',
	 *     filename: 'orbit-frames',
	 *     frameCount: 120,
	 *     frameRate: 30,
	 *     frameOptions: { scale: 2 },
	 * });
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#savezip | TextmodeExportAPI.saveZip API reference}
	 */
	saveZip(options: ZIPExportOptions): Promise<void>;

	/**
	 * Captures a deterministic frame sequence as an in-memory ZIP archive without downloading it.
	 *
	 * Peak memory includes the completed ZIP because this method returns a `Blob`; individual uncompressed frame
	 * payloads are serialized and released sequentially.
	 *
	 * @param options Required archive format, deterministic capture controls, and per-frame exporter options.
	 * @returns The completed `application/zip` blob.
	 * @throws {Error} When validation, capture, serialization, archive writing, or cancellation fails.
	 *
	 * @category ZIP frame-sequence export
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/zipSequence/sketch.js}
	 *
	 * @example
	 * ```ts
	 * const archive = await t.toZipBlob({ format: 'svg', frameCount: 60, frameRate: 24 });
	 * ```
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/TextmodeExportAPI#tozipblob | TextmodeExportAPI.toZipBlob API reference}
	 */
	toZipBlob(options: ZIPExportOptions): Promise<Blob>;
}
