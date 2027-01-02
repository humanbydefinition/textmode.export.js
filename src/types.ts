import type { ImageExportOptions } from './exporters/image';
import type { TXTExportOptions } from './exporters/txt';
import type { SVGExportOptions } from './exporters/svg';
import type { GIFExportOptions } from './exporters/gif';
import type { VideoExportOptions } from './exporters/video';
import type { JSONExportOptions, JSONSequenceExportOptions } from './exporters/json';
import type { TextmodeDocumentJSON } from '@textmode/document';
import type { ZIPExportOptions } from './exporters/zip';

/**
 * Default TXT export fields controlled by the export overlay.
 *
 * @category Overlay defaults
 */
export type TXTOverlayDefaults = Pick<TXTExportOptions, 'preserveTrailingSpaces' | 'emptyCharacter'>;

/**
 * Default JSON export fields controlled by the export overlay. JSON exports
 * include all layers by default.
 *
 * @category Overlay defaults
 */
export type JSONOverlayDefaults = Pick<JSONExportOptions, 'target' | 'pretty' | 'includeMetadata' | 'colorMode'>;

/**
 * Default image export fields controlled by the export overlay.
 *
 * @category Overlay defaults
 */
export type ImageOverlayDefaults = Pick<ImageExportOptions, 'format' | 'scale'>;

/**
 * Default SVG export fields controlled by the export overlay. The curated
 * target is `'all'`; `resetDefaults('svg')` restores that value. Set
 * `target: 'selected'` to keep the legacy single-layer SVG in the overlay.
 *
 * @category Overlay defaults
 */
export type SVGOverlayDefaults = Pick<
	SVGExportOptions,
	'target' | 'includeBackgroundRectangles' | 'drawMode' | 'strokeWidth'
>;

/**
 * Default GIF export fields controlled by the export overlay.
 *
 * @category Overlay defaults
 */
export type GIFOverlayDefaults = Pick<GIFExportOptions, 'frameCount' | 'frameRate' | 'scale' | 'repeat'>;

/**
 * Default video export fields controlled by the export overlay.
 *
 * @category Overlay defaults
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
 * @category Overlay defaults
 */
export interface ExportDefaults {
	/**
	 * Export format selected by default in the overlay.
	 */
	format: 'txt' | 'json' | 'image' | 'gif' | 'video' | 'svg';
	txt: TXTOverlayDefaults;
	json: JSONOverlayDefaults;
	image: ImageOverlayDefaults;
	svg: SVGOverlayDefaults;
	gif: GIFOverlayDefaults;
	video: VideoOverlayDefaults;
}

/**
 * Partial patch accepted by {@link ExportOverlayController.setDefaults}.
 *
 * Every supplied per-format sub-object is deep-merged into the corresponding
 * format's curated defaults. Top-level `format` changes the overlay's selected
 * format. Omitted keys keep their current value.
 *
 * @example
 * ```ts
 * t.exportOverlay.setDefaults({ format: 'image', image: { scale: 2 }, gif: { frameRate: 30 } });
 * ```
 *
 * @category Overlay defaults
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
 */
export interface ExportOverlayPositionInput {
	offsetX: number;
	offsetY: number;
}

/**
 * Control the visibility, placement and defaults of the built-in export overlay.
 *
 * Access the controller through `t.exportOverlay` on a sketch that installed
 * {@link ExportPlugin}.
 *
 * @category Overlay
 *
 * @categoryDescription Visibility
 * Check or change whether the controls are visible.
 *
 * @categoryDescription Position
 * Read, change or reset the position of the controls.
 *
 * @categoryDescription Overlay defaults
 * Read, update or reset format settings.
 *
 * @showCategories
 */
export interface ExportOverlayController {
	/**
	 * Show the export overlay UI.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @category Visibility
	 */
	show(): void;

	/**
	 * Hide the export overlay UI.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @category Visibility
	 */
	hide(): void;

	/**
	 * Toggle the export overlay UI visibility.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @category Visibility
	 */
	toggle(): void;

	/**
	 * Check whether the export overlay is currently visible.
	 *
	 * @returns `true` when the overlay is visible; `false` otherwise.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/init/sketch.js}
	 *
	 * @category Visibility
	 */
	isVisible(): boolean;

	/**
	 * Restore the export overlay to its default canvas-relative placement and
	 * clear any remembered placement.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @category Position
	 */
	resetPosition(): void;

	/**
	 * Read the current export overlay placement.
	 *
	 * @returns The current canvas-relative overlay placement state.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @category Position
	 */
	getPosition(): Readonly<ExportOverlayPosition>;

	/**
	 * Move the export overlay to a custom canvas-relative placement and
	 * remember that placement for future sessions on the same origin.
	 *
	 * @param position - Canvas-relative overlay offsets in CSS pixels.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/overlayPosition/sketch.js}
	 *
	 * @category Position
	 */
	setPosition(position: ExportOverlayPositionInput): void;

	/**
	 * Override the curated overlay defaults at runtime.
	 *
	 * Merges the supplied patch into the internal defaults store. Per-format
	 * option patches are pushed into mounted blades; top-level `format` updates
	 * the overlay's selected export format immediately.
	 *
	 * @param patch - Partial defaults to merge per format.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/defaults/sketch.js}
	 *
	 * @category Overlay defaults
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
	 * @category Overlay defaults
	 */
	getDefaults(): Readonly<ExportDefaults>;

	/**
	 * Restore one or all formats to the library's curated defaults.
	 *
	 * If a format is specified, only that format is reset; otherwise all
	 * formats are restored.
	 *
	 * @param format - Optional format to reset. Omit to reset all.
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
	 * @category Overlay defaults
	 */
	resetDefaults(format?: keyof ExportDefaults): void;
}

/**
 * Runtime export helpers that `ExportPlugin` attaches to the `Textmodifier` instance.
 *
 * Access these helpers on the sketch instance, for example `t.saveCanvas()`.
 * Exporters that target layers read the layer stack from the sketch they
 * were installed on.
 *
 * @category Core workflow
 *
 * @categoryDescription Canvas capture
 * Copy the rendered canvas, save a still or return an image blob.
 *
 * @categoryDescription GIF export
 * Save an animated GIF or return its blob.
 *
 * @categoryDescription Video export
 * Save a video or return encoded video data as a blob.
 *
 * @categoryDescription Layer data export
 * Read or save text and SVG from the selected layer or supported stack.
 *
 * @categoryDescription JSON document data
 * Get a document object, serialize it or save it as JSON.
 *
 * @categoryDescription JSON frame-sequence export
 * Save a JSON sequence or return it as a blob.
 *
 * @categoryDescription ZIP frame-sequence export
 * Save a ZIP archive or return its blob.
 *
 * @categoryDescription Overlay
 * Access the sketch's export controls.
 *
 * @example
 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
 *
 * @showCategories
 */
export interface TextmodeExportAPI {
	/**
	 * Access the sketch's export controls.
	 *
	 * @category Overlay
	 */
	exportOverlay: ExportOverlayController;

	/**
	 * Save the current canvas content to an image file *(`'png'` by default)*.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @category Canvas capture
	 */
	saveCanvas(options?: ImageExportOptions): Promise<void>;

	/**
	 * Generate the current canvas as an image blob without downloading it.
	 *
	 * @param options - Export options.
	 * @returns An image blob of the current canvas.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @category Canvas capture
	 */
	toImageBlob(options?: ImageExportOptions): Promise<Blob>;

	/**
	 * Copy the current canvas to the user's clipboard as an image.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/canvasStills/sketch.js}
	 *
	 * @category Canvas capture
	 */
	copyCanvas(options?: ImageExportOptions): Promise<void>;

	/**
	 * Download all managed layers as an SVG file by default.
	 * Pass `target: 'selected'` to keep the legacy single-layer output. In that mode,
	 * `layer` selects the layer and defaults to the base layer. SVG export requires
	 * every exported layer to use a `TextmodeFont`; tileset layers cause an error.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/svgExport/sketch.js}
	 *
	 * @category Layer data export
	 */
	saveSVG(options?: SVGExportOptions): void;

	/**
	 * Download the selected layer's text content as a plain-text file.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
	 *
	 * @category Layer data export
	 */
	saveStrings(options?: TXTExportOptions): void;

	/**
	 * Generate SVG markup for all managed layers by default.
	 * Pass `target: 'selected'` to keep the legacy single-layer output. In that mode,
	 * `layer` selects the layer and defaults to the base layer. SVG export requires
	 * every exported layer to use a `TextmodeFont`; tileset layers cause an error.
	 *
	 * @param options - Export options.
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
	 * @category Layer data export
	 */
	toSVG(options?: SVGExportOptions): string;

	/**
	 * Produce the selected layer's text content as a string.
	 *
	 * @param options - Export options.
	 * @returns The textual representation of the artwork.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/layerTargets/sketch.js}
	 *
	 * @category Layer data export
	 */
	toString(options?: TXTExportOptions): string;

	/**
	 * Produce a 4.2.0 document with a nonempty frames array. The full layer stack
	 * is included by default. Selected layers retain their visibility, opacity,
	 * blending, and transforms. With textmode.js 0.20.0-beta.3 or later, the
	 * export includes explicit layer names.
	 *
	 * @param options - Export options.
	 * @returns The JSON document representing the selected layer or layer stack.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonDocument/sketch.js}
	 *
	 * @example
	 * ```ts
	 * t.layers.base.name('Background');
	 * const document = t.toJSON({ target: 'selected', layer: t.layers.base });
	 * console.log(document.frames[0].layers[0].name); // 'Background'
	 * ```
	 *
	 * @category JSON document data
	 */
	toJSON(options?: JSONExportOptions): TextmodeDocumentJSON;

	/**
	 * Produce the full layer stack as a v4 JSON document string by default.
	 *
	 * @param options - Export options.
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
	 * @category JSON document data
	 */
	toJSONString(options?: JSONExportOptions): string;

	/**
	 * Download the full layer stack as a v4 JSON document by default.
	 *
	 * @param options - Export options.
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
	 * @category JSON document data
	 */
	saveJSON(options?: JSONExportOptions): void;

	/**
	 * Capture a fixed-rate sequence as one JSON blob.
	 *
	 * @param options - Export options.
	 * @returns The completed JSON sequence blob.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonSequence/sketch.js}
	 *
	 * @category JSON frame-sequence export
	 */
	toJSONSequenceBlob(options?: JSONSequenceExportOptions): Promise<Blob>;

	/**
	 * Capture and download a fixed-rate JSON sequence.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/jsonSequence/sketch.js}
	 *
	 * @category JSON frame-sequence export
	 */
	saveJSONSequence(options?: JSONSequenceExportOptions): Promise<void>;

	/**
	 * Record an animated GIF and save it to disk.
	 *
	 * @param options - Export options.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/gifExport/sketch.js}
	 *
	 * @category GIF export
	 */
	saveGIF(options?: GIFExportOptions): Promise<void>;

	/**
	 * Generate an animated GIF blob without downloading it.
	 *
	 * @param options - Export options.
	 * @returns An animated GIF blob.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/gifExport/sketch.js}
	 *
	 * @category GIF export
	 */
	toGIFBlob(options?: GIFExportOptions): Promise<Blob>;

	/**
	 * Capture a video and save it to disk *(`'mp4'` by default)*.
	 *
	 * @param options - Export options.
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
	 * @category Video export
	 */
	saveVideo(options?: VideoExportOptions): Promise<void>;

	/**
	 * Generate an in-memory video blob without downloading it.
	 *
	 * `destination` is only used by {@link saveVideo}; this method always buffers and returns a `Blob`.
	 *
	 * @param options - Export options.
	 * @returns Encoded video data as a blob.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/videoExport/sketch.js}
	 *
	 * @category Video export
	 */
	toVideoBlob(options?: VideoExportOptions): Promise<Blob>;

	/**
	 * Capture and download a deterministic frame sequence as a ZIP archive.
	 *
	 * The archive contains a versioned manifest followed by one-based, zero-padded frame files. ZIP export is available
	 * through code only and does not appear in the export overlay.
	 *
	 * @param options - Required archive format, deterministic capture controls, and per-frame exporter options.
	 * @returns A promise that resolves after the archive download is initiated.
	 * @throws {Error} When validation, capture, serialization, archive writing, or download fails.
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
	 * @category ZIP frame-sequence export
	 */
	saveZip(options: ZIPExportOptions): Promise<void>;

	/**
	 * Capture a deterministic frame sequence as an in-memory ZIP archive without downloading it.
	 *
	 * Peak memory includes the completed ZIP because this method returns a `Blob`; individual uncompressed frame
	 * payloads are serialized and released sequentially.
	 *
	 * @param options - Required archive format, deterministic capture controls, and per-frame exporter options.
	 * @returns The completed `application/zip` blob.
	 * @throws {Error} When validation, capture, serialization, archive writing, or cancellation fails.
	 *
	 * @example
	 * {@includeCode ../examples/ExportPlugin/zipSequence/sketch.js}
	 *
	 * @example
	 * ```ts
	 * const archive = await t.toZipBlob({ format: 'svg', frameCount: 60, frameRate: 24 });
	 * ```
	 *
	 * @category ZIP frame-sequence export
	 */
	toZipBlob(options: ZIPExportOptions): Promise<Blob>;
}
