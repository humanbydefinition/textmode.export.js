import type { Textmodifier } from 'textmode.js';

import { SVGExporter, type SVGExportOptions } from '../exporters/svg/index.js';
import { ImageExporter, type ImageExportOptions } from '../exporters/image/index.js';
import { TXTExporter, type TXTExportOptions } from '../exporters/txt/index.js';
import { GIFExporter, type GIFExportOptions } from '../exporters/gif/index.js';
import { VideoExporter } from '../exporters/video/VideoExporter.js';
import type { VideoExportOptions } from '../exporters/video/index.js';
import {
	JSONExporter,
	JSONSequenceExporter,
	JSONSequenceExportError,
	normalizeJSONSequenceError,
	type JSONExportOptions,
	type JSONSequenceExportOptions,
} from '../exporters/json/index.js';
import { ZIPExporter, type ZIPExportOptions } from '../exporters/zip/index.js';
import { createExportOverlay } from '../overlay/index.js';
import type { OverlayController } from '../overlay/core/OverlayController.js';
import { createLayerTargetProvider, ExclusiveCaptureGate } from '../exporters/base/index.js';
import { normalizeVideoExportError } from '../exporters/video/errors.js';
import { normalizeZIPExportError } from '../exporters/zip/errors.js';
import type { ExportDefaults, ExportDefaultsPatch, ExportOverlayController, TextmodeExportAPI } from '../types.js';

export const EXPORT_API_METHOD_KEYS: ReadonlyArray<Exclude<keyof TextmodeExportAPI, 'exportOverlay'>> = [
	'saveCanvas',
	'toImageBlob',
	'copyCanvas',
	'saveSVG',
	'saveStrings',
	'toSVG',
	'toString',
	'toJSON',
	'toJSONString',
	'saveJSON',
	'toJSONSequenceBlob',
	'saveJSONSequence',
	'saveGIF',
	'toGIFBlob',
	'saveVideo',
	'toVideoBlob',
	'saveZip',
	'toZipBlob',
];

type PostDrawSubscription = (callback: () => void) => () => void;

/**
 * Deep export implementation for one installed plugin instance.
 *
 * The host adapter registers this controller's API as extensions. The controller owns
 * DOM resources, post-draw subscriptions, and abort controllers for asynchronous capture.
 */
export class TextmodeExportController {
	public readonly api: TextmodeExportAPI;

	private readonly _registerPostDrawHook: PostDrawSubscription;
	private readonly _activeOperations = new Set<AbortController>();
	private readonly _captureGate = new ExclusiveCaptureGate();
	private readonly _overlayController: OverlayController;
	private readonly _stopOverlayRefresh: () => void;
	private _disposed = false;

	constructor(textmodifier: Textmodifier, registerPostDrawHook: PostDrawSubscription) {
		this._registerPostDrawHook = registerPostDrawHook;

		const exportMethods: Omit<TextmodeExportAPI, 'exportOverlay'> = {
			saveCanvas: async (options: ImageExportOptions = {}) => {
				this._assertLive();
				return new ImageExporter()._saveImage(textmodifier.canvas, options);
			},
			copyCanvas: async (options: ImageExportOptions = {}) => {
				this._assertLive();
				return new ImageExporter()._copyImageToClipboard(textmodifier.canvas, options);
			},
			toImageBlob: async (options: ImageExportOptions = {}) => {
				this._assertLive();
				return new ImageExporter()._toImageBlob(textmodifier.canvas, options);
			},
			saveSVG: (options: SVGExportOptions = {}) => {
				this._assertLive();
				new SVGExporter()._saveSVG(textmodifier, options);
			},
			saveStrings: (options: TXTExportOptions = {}) => {
				this._assertLive();
				new TXTExporter()._saveTXT(textmodifier, options);
			},
			toSVG: (options: SVGExportOptions = {}) => {
				this._assertLive();
				return new SVGExporter()._generateSVG(textmodifier, options);
			},
			toString: (options: TXTExportOptions = {}) => {
				this._assertLive();
				return new TXTExporter()._generateTXT(textmodifier, options);
			},
			toJSON: (options: JSONExportOptions = {}) => {
				this._assertLive();
				return new JSONExporter()._generateJSONData(textmodifier, options);
			},
			toJSONString: (options: JSONExportOptions = {}) => {
				this._assertLive();
				return new JSONExporter()._generateJSONString(textmodifier, options);
			},
			saveJSON: (options: JSONExportOptions = {}) => {
				this._assertLive();
				new JSONExporter()._saveJSON(textmodifier, options);
			},
			toJSONSequenceBlob: (options = {}) =>
				this._runJSONCapture(options, (signal) =>
					new JSONSequenceExporter(textmodifier, this._registerPostDrawHook)._generateBlob({
						...options,
						signal,
					})
				),
			saveJSONSequence: (options = {}) =>
				this._runJSONCapture(options, (signal) =>
					new JSONSequenceExporter(textmodifier, this._registerPostDrawHook)._save({ ...options, signal })
				),

			saveGIF: (options: GIFExportOptions = {}) =>
				this._runCaptureOperation('gif', options.signal, (signal) =>
					new GIFExporter(textmodifier, (callback) => this._registerPostDrawHook(callback))._saveGIF({
						...options,
						signal,
					})
				),
			toGIFBlob: (options: GIFExportOptions = {}) =>
				this._runCaptureOperation('gif', options.signal, (signal) =>
					new GIFExporter(textmodifier, (callback) => this._registerPostDrawHook(callback))._generateGIFBlob({
						...options,
						signal,
					})
				),
			saveVideo: (options: VideoExportOptions = {}) =>
				this._runCaptureOperation('video', options.signal, (signal) =>
					new VideoExporter(textmodifier, (callback) => this._registerPostDrawHook(callback))._saveVideo({
						...options,
						signal,
					})
				),
			toVideoBlob: (options: VideoExportOptions = {}) =>
				this._runCaptureOperation('video', options.signal, (signal) =>
					new VideoExporter(textmodifier, (callback) =>
						this._registerPostDrawHook(callback)
					)._generateVideoBlob({
						...options,
						signal,
					})
				),
			saveZip: async (options: ZIPExportOptions) =>
				this._runCaptureOperation(
					'zip',
					options?.signal,
					(signal) =>
						new ZIPExporter(textmodifier, (callback) => this._registerPostDrawHook(callback))._saveZIP({
							...options,
							signal,
						}),
					(error) => this._emitZIPGateError(options, error)
				),
			toZipBlob: async (options: ZIPExportOptions) =>
				this._runCaptureOperation(
					'zip',
					options?.signal,
					(signal) =>
						new ZIPExporter(textmodifier, (callback) =>
							this._registerPostDrawHook(callback)
						)._generateZIPBlob({
							...options,
							signal,
						}),
					(error) => this._emitZIPGateError(options, error)
				),
		};

		const exportAPI = {
			...exportMethods,
			exportOverlay: undefined as unknown as ExportOverlayController,
		} as TextmodeExportAPI;
		this.api = exportAPI;
		const overlayController = createExportOverlay(textmodifier, exportAPI, createLayerTargetProvider(textmodifier));
		let stopOverlayRefresh: () => void;
		try {
			stopOverlayRefresh = this._registerPostDrawHook(() => {
				if (!this._disposed && overlayController.isVisible()) overlayController.refreshLayerTargets();
			});
		} catch (error) {
			overlayController._dispose();
			throw error;
		}
		this._overlayController = overlayController;
		this._stopOverlayRefresh = stopOverlayRefresh;
		exportAPI.exportOverlay = this._createOverlayAPI();
	}

	public dispose(): void {
		if (this._disposed) return;
		this._disposed = true;
		for (const controller of this._activeOperations) controller.abort();
		this._activeOperations.clear();
		this._captureGate.dispose();
		this._stopOverlayRefresh();
		this._overlayController._dispose();
	}

	private _createOverlayAPI(): ExportOverlayController {
		return {
			show: () => {
				this._assertLive();
				this._overlayController.show();
			},
			hide: () => {
				this._assertLive();
				this._overlayController.hide();
			},
			toggle: () => {
				this._assertLive();
				this._overlayController.toggle();
			},
			isVisible: () => {
				this._assertLive();
				return this._overlayController.isVisible();
			},
			resetPosition: () => {
				this._assertLive();
				this._overlayController.resetPosition();
			},
			getPosition: () => {
				this._assertLive();
				return this._overlayController.getPosition();
			},
			setPosition: (position) => {
				this._assertLive();
				this._overlayController.setPosition(position);
			},
			setDefaults: (patch: ExportDefaultsPatch) => {
				this._assertLive();
				this._overlayController.setDefaults(patch);
			},
			getDefaults: () => {
				this._assertLive();
				return this._overlayController.getDefaults();
			},
			resetDefaults: (format?: keyof ExportDefaults) => {
				this._assertLive();
				this._overlayController.resetDefaults(format);
			},
		};
	}

	private _runOperation<T>(
		callerSignal: AbortSignal | undefined,
		operation: (signal: AbortSignal) => Promise<T>
	): Promise<T> {
		this._assertLive();
		const controller = new AbortController();
		const combined = new AbortController();
		const abortFromCaller = () => combined.abort();
		const abortFromController = () => combined.abort();
		callerSignal?.addEventListener('abort', abortFromCaller, { once: true });
		controller.signal.addEventListener('abort', abortFromController, { once: true });
		if (callerSignal?.aborted) combined.abort();
		this._activeOperations.add(controller);

		return Promise.resolve()
			.then(() => operation(combined.signal))
			.finally(() => {
				callerSignal?.removeEventListener('abort', abortFromCaller);
				controller.signal.removeEventListener('abort', abortFromController);
				this._activeOperations.delete(controller);
			});
	}

	private _runJSONCapture<T>(
		options: JSONSequenceExportOptions,
		operation: (signal: AbortSignal) => Promise<T>
	): Promise<T> {
		return this._runCaptureOperation('json', options.signal, operation).catch((error: unknown) => {
			const normalized = normalizeJSONSequenceError(error);
			if (normalized.code === 'JSON_SEQUENCE_BUSY' || normalized.code === 'JSON_SEQUENCE_DISPOSED') {
				const count = options.frameCount;
				const totalFrames = Number.isSafeInteger(count) && count! > 0 && count! <= 65_536 ? count! : 300;
				try {
					options.onProgress?.({
						state: 'error',
						frameIndex: 0,
						totalFrames,
						progress: 0,
						message: normalized.message,
					});
				} catch {
					/* Preserve the capture error. */
				}
			}
			throw normalized;
		});
	}

	private _runCaptureOperation<T>(
		kind: 'gif' | 'video' | 'zip' | 'json',
		callerSignal: AbortSignal | undefined,
		operation: (signal: AbortSignal) => Promise<T>,
		onZIPGateError?: (error: ReturnType<typeof normalizeZIPExportError>) => void
	): Promise<T> {
		if (kind === 'json' && this._disposed)
			return Promise.reject(
				new JSONSequenceExportError('JSON_SEQUENCE_DISPOSED', 'The textmode export plugin has been disposed.')
			);
		return this._runOperation(callerSignal, async (signal) => {
			let release: (() => void) | undefined;
			try {
				release = this._captureGate.acquire();
			} catch (error) {
				if (kind === 'video') throw normalizeVideoExportError(error);
				if (kind === 'json') throw normalizeJSONSequenceError(error);
				if (kind === 'zip') {
					const zipError = normalizeZIPExportError(error);
					onZIPGateError?.(zipError);
					throw zipError;
				}
				throw error;
			}

			try {
				return await operation(signal);
			} finally {
				release();
			}
		});
	}

	private _emitZIPGateError(
		options: ZIPExportOptions | undefined,
		error: ReturnType<typeof normalizeZIPExportError>
	): void {
		const requestedFrameCount = options?.frameCount;
		const totalFrames =
			Number.isInteger(requestedFrameCount) &&
			(requestedFrameCount as number) >= 1 &&
			(requestedFrameCount as number) <= 65_534
				? (requestedFrameCount as number)
				: 300;
		options?.onProgress?.({
			state: 'error',
			frameIndex: 0,
			totalFrames,
			progress: 0,
			message: error.message,
		});
	}

	private _assertLive(): void {
		if (this._disposed) throw new Error('Textmode export plugin has been disposed.');
	}
}
