import type { PrepareExportFrame } from '../base/index';
import type { ImageExportOptions } from '../image/index';
import type { SVGExportOptions } from '../svg/index';
import type { TXTExportOptions } from '../txt/index';

/**
 * File format used for every frame in a ZIP frame-sequence export.
 *
 * @category ZIP frame-sequence export
 */
export type ZIPFrameFormat = 'png' | 'jpg' | 'webp' | 'svg' | 'txt';

/**
 * Lifecycle state reported by a ZIP frame-sequence export.
 *
 * @category ZIP frame-sequence export
 */
export type ZIPExportState = 'capturing' | 'finalizing' | 'completed' | 'error';

/**
 * Machine-readable ZIP export failure category.
 *
 * @category ZIP frame-sequence export
 */
export type ZIPExportErrorCode =
	| 'ZIP_EXPORT_INVALID_OPTIONS'
	| 'ZIP_EXPORT_ENCODING_UNSUPPORTED'
	| 'ZIP_EXPORT_TOO_LARGE'
	| 'ZIP_EXPORT_ABORTED'
	| 'ZIP_EXPORT_TIMEOUT'
	| 'ZIP_EXPORT_BUSY'
	| 'ZIP_EXPORT_DISPOSED'
	| 'ZIP_EXPORT_FAILED';

/**
 * Progress information emitted while ZIP frames are captured and archived.
 *
 * @category ZIP frame-sequence export
 */
export interface ZIPExportProgress {
	/**
	 * Current ZIP export state.
	 */
	state: ZIPExportState;
	/**
	 * Number of completed frame entries.
	 */
	frameIndex: number;
	/**
	 * Total number of frame entries planned for the archive.
	 */
	totalFrames: number;
	/**
	 * Normalized completed-frame ratio from `0` through `1`.
	 */
	progress: number;
	/**
	 * Optional failure message for an `error` event.
	 */
	message?: string;
}

/**
 * Options shared by all ZIP frame formats.
 *
 * Set these alongside the required `format` in {@link ZIPExportOptions}.
 * For example, `frameCount: 120` and `frameRate: 30` capture four seconds.
 *
 * @category ZIP frame-sequence export
 */
export interface ZIPCaptureOptions {
	/**
	 * Target archive filename, with or without `.zip`.
	 */
	filename?: string;
	/**
	 * Number of frames to capture, from 1 through 65,534. Defaults to `300`.
	 */
	frameCount?: number;
	/**
	 * Number of frames to capture per second. Must be greater than zero and finite. Defaults to `60`.
	 */
	frameRate?: number;
	/**
	 * Updates external state before each frame is drawn. The callback receives `frameIndex` (starting at zero),
	 * `frameCount`, `frameRate`, `startSeconds`, `centerSeconds`, `endSeconds`, and an optional abort `signal`.
	 * Use `centerSeconds` to sample external media. Capture waits for a returned promise before drawing.
	 */
	prepareFrame?: PrepareExportFrame;
	/**
	 * Cancels capture, serialization, or archive finalization.
	 */
	signal?: AbortSignal;
	/**
	 * Receives capture and archive lifecycle updates.
	 */
	onProgress?: (progress: ZIPExportProgress) => void;
}

/**
 * Options accepted by `frameOptions` for each ZIP frame format.
 *
 * Choose the frame format with {@link ZIPExportOptions}. Set the archive filename
 * on {@link ZIPCaptureOptions}, not inside `frameOptions`. For image frames,
 * the outer `format` also selects the image format.
 *
 * @category ZIP frame-sequence export
 */
export interface ZIPFrameOptionsMap {
	/**
	 * PNG image settings, such as `scale`. See {@link ImageExportOptions}.
	 */
	png: Omit<ImageExportOptions, 'filename' | 'format'>;
	/**
	 * JPEG image settings, such as `scale`. See {@link ImageExportOptions}.
	 */
	jpg: Omit<ImageExportOptions, 'filename' | 'format'>;
	/**
	 * WebP image settings, such as `scale`. See {@link ImageExportOptions}.
	 */
	webp: Omit<ImageExportOptions, 'filename' | 'format'>;
	/**
	 * SVG settings, such as `target` and `drawMode`. Defaults to all managed layers
	 * and the backing-store canvas dimensions. Use `{ target: 'selected' }` for a
	 * base-layer frame with the legacy grid dimensions. Every SVG frame must keep the
	 * same dimensions as the first frame in the archive. All exported layers must use
	 * `TextmodeFont`; any tileset layer in all mode, including hidden layers, fails the capture. See {@link SVGExportOptions}.
	 */
	svg: Omit<SVGExportOptions, 'filename'>;
	/**
	 * Text layer settings, such as `preserveTrailingSpaces`. See {@link TXTExportOptions}.
	 */
	txt: Omit<TXTExportOptions, 'filename'>;
}

/**
 * Options for capturing a frame sequence as a ZIP archive.
 *
 * Set the required `format` to `png`, `jpg`, `webp`, `svg`, or `txt`.
 * Add shared capture settings such as `frameCount`, `frameRate`, and `filename`
 * from {@link ZIPCaptureOptions}. Use `frameOptions` for settings specific to
 * the selected format; {@link ZIPFrameOptionsMap} lists the available options.
 * Set the archive filename and image format on the outer options, not in `frameOptions`.
 *
 * @example
 * Capture 120 PNG frames at 30 frames per second, scaled to double size:
 * ```ts
 * await t.saveZip({
 *     format: 'png',
 *     filename: 'animation',
 *     frameCount: 120,
 *     frameRate: 30,
 *     frameOptions: { scale: 2 },
 * });
 * ```
 *
 * @example
 * Capture SVG frames with outlined characters:
 * ```ts
 * const archive = await t.toZipBlob({
 *     format: 'svg',
 *     frameCount: 60,
 *     frameRate: 30,
 *     frameOptions: { drawMode: 'stroke', strokeWidth: 1.5 },
 * });
 * ```
 *
 * @example
 * Capture base-layer SVG frames with the legacy grid crop:
 * ```ts
 * await t.saveZip({
 *     format: 'svg',
 *     frameCount: 60,
 *     frameRate: 30,
 *     frameOptions: { target: 'selected' },
 * });
 * ```
 *
 * SVG ZIP frames must keep one width and height throughout the capture. All-layer
 * frames use the canvas backing-store dimensions; selected frames use the selected
 * layer's grid dimensions.
 *
 * @category ZIP frame-sequence export
 */
export type ZIPExportOptions = {
	[F in ZIPFrameFormat]: ZIPCaptureOptions & {
		format: F;
		frameOptions?: ZIPFrameOptionsMap[F];
	};
}[ZIPFrameFormat];

export interface ZIPGenerationOptions {
	format: ZIPFrameFormat;
	filename?: string;
	frameCount: number;
	frameRate: number;
	frameOptions: unknown;
	prepareFrame?: PrepareExportFrame;
	signal?: AbortSignal;
	onProgress?: (progress: ZIPExportProgress) => void;
}

export type ZIPEntryCompression = 'store' | 'deflate';

export interface ZIPFrameSerializer {
	readonly extension: `.${ZIPFrameFormat}`;
	readonly compression: ZIPEntryCompression;
	getDimensions(context: { canvas: HTMLCanvasElement; frameOptions: unknown }): {
		width: number;
		height: number;
	};
	serialize(context: { canvas: HTMLCanvasElement; frameOptions: unknown; createdAt: Date }): Promise<Uint8Array>;
}

export interface ZIPFrameSequenceManifest {
	schema: 'textmode.frame-sequence';
	schemaVersion: '1.0.0';
	generator: {
		name: 'textmode.export.js';
		version: string;
	};
	createdAt: string;
	format: ZIPFrameFormat;
	frameCount: number;
	frameRate: number;
	width: number;
	height: number;
	indexBase: 1;
	filePattern: string;
}
