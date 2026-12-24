import { LayerBlendMode, type Textmodifier, type TextmodeFont, type TextmodeGrid } from 'textmode.js';
import type { ResolvedLayerStackExportTarget } from '../base/index.js';
import {
	FileHandler,
	getLayerBlendModeName,
	resolveLayerExportTarget,
	resolveLayerStackExportTargets,
} from '../base/index.js';
import { isTilesetAtlas } from '../json/tileset-reference.js';
import { SVGContentGenerator } from './SVGContentGenerator.js';
import { SVGDataExtractor } from './SVGDataExtractor.js';
import {
	SVGStackComposer,
	isValidSVGGrid,
	resolveCSSBlendMode,
	type SVGStackLayerContent,
} from './SVGStackComposer.js';
import type { RGBA, SVGExportOptions, SVGGenerationOptions } from './types.js';

interface SVGDimensions {
	width: number;
	height: number;
}

interface SVGStackSnapshot {
	width: number;
	height: number;
	layers: Array<{
		target: Omit<ResolvedLayerStackExportTarget, 'font'> & { font: TextmodeFont };
		background?: RGBA;
	}>;
	backdrop?: RGBA;
	includeOutsideBackgrounds: boolean;
}

/**
 * Main SVG exporter for textmode.js. It keeps selected-layer output and composes
 * the managed layer stack into a self-contained, canvas-sized SVG by default.
 */
export class SVGExporter {
	private _normalizeOptions(options: SVGExportOptions): SVGGenerationOptions {
		if (!options || typeof options !== 'object' || Array.isArray(options)) {
			throw new TypeError('[textmode-export] SVG options must be an object.');
		}

		const rawTarget = (options as { target?: unknown }).target;
		const target = rawTarget === undefined ? 'all' : rawTarget;
		if (target !== 'selected' && target !== 'all') {
			throw new TypeError("[textmode-export] SVG target must be 'selected' or 'all'.");
		}

		const includeBackgroundRectangles = options.includeBackgroundRectangles ?? true;
		if (typeof includeBackgroundRectangles !== 'boolean') {
			throw new TypeError('[textmode-export] SVG includeBackgroundRectangles must be a boolean.');
		}
		const drawMode = options.drawMode ?? 'fill';
		if (drawMode !== 'fill' && drawMode !== 'stroke') {
			throw new TypeError("[textmode-export] SVG drawMode must be 'fill' or 'stroke'.");
		}
		let strokeWidth = options.strokeWidth ?? 1;
		if (drawMode === 'stroke') {
			if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth) || strokeWidth < 0) {
				throw new TypeError(
					'[textmode-export] SVG strokeWidth must be a finite number greater than or equal to zero.'
				);
			}
		} else if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth)) {
			// Fill mode does not use this value. Keep unusable runtime input out of generated markup.
			strokeWidth = 1;
		}

		const rawBackground = (options as { background?: unknown }).background;
		let background: SVGGenerationOptions['background'];
		if (rawBackground === undefined) {
			background = 'transparent';
		} else if (rawBackground === 'transparent' || rawBackground === 'layer') {
			background = rawBackground;
		} else {
			background = this._readColor(rawBackground);
		}

		return {
			target,
			includeBackgroundRectangles,
			drawMode,
			strokeWidth,
			background,
			filename: options.filename,
			layer: options.layer,
		};
	}

	private _readColor(value: unknown): RGBA {
		if (!value || typeof value !== 'object') {
			throw new TypeError('[textmode-export] SVG background must be transparent, layer, or a TextmodeColor.');
		}
		const color = value as RGBA;
		if (
			![color.r, color.g, color.b, color.a].every(
				(channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255
			)
		) {
			throw new TypeError('[textmode-export] SVG colors must have integer RGBA channels from 0 to 255.');
		}
		return { r: color.r, g: color.g, b: color.b, a: color.a };
	}

	private _validateCanvas(width: number, height: number): void {
		if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
			throw new TypeError('[textmode-export] SVG canvas dimensions must be positive finite numbers.');
		}
	}

	private _assertFontTarget<T extends { id: string; font: unknown }>(
		target: T
	): asserts target is T & { font: TextmodeFont } {
		if (isTilesetAtlas(target.font)) {
			throw new TypeError(
				`[textmode-export] SVG export only supports TextmodeFont layers; layer "${target.id}" uses a TextmodeTileset.`
			);
		}
	}

	private _getCanvasDimensions(textmodifier: Textmodifier): SVGDimensions {
		const { width, height } = textmodifier;
		this._validateCanvas(width, height);
		return { width, height };
	}

	private _snapshotStack(textmodifier: Textmodifier, options: SVGGenerationOptions): SVGStackSnapshot {
		const { width, height } = this._getCanvasDimensions(textmodifier);
		const targets = resolveLayerStackExportTargets(textmodifier);
		const layers = targets.map((target) => {
			this._assertFontTarget(target);
			const grid = target.grid;
			const offsetX = grid.offsetX ?? 0;
			const offsetY = grid.offsetY ?? 0;
			if (
				!isValidSVGGrid(grid) ||
				![offsetX, offsetY, target.offsetX, target.offsetY, target.rotationZ, target.opacity].every(
					Number.isFinite
				) ||
				target.opacity < 0 ||
				target.opacity > 1
			) {
				throw new TypeError(`[textmode-export] Invalid SVG geometry or opacity for layer "${target.id}".`);
			}

			const gridSnapshot = {
				cols: grid.cols,
				rows: grid.rows,
				cellWidth: grid.cellWidth,
				cellHeight: grid.cellHeight,
				width: grid.width,
				height: grid.height,
				offsetX,
				offsetY,
			} as TextmodeGrid;
			const layerSnapshot: Omit<ResolvedLayerStackExportTarget, 'font'> & { font: TextmodeFont } = {
				...target,
				grid: gridSnapshot,
				offsetX: target.offsetX,
				offsetY: target.offsetY,
				rotationZ: target.rotationZ,
				visible: target.visible,
				opacity: target.opacity,
			};
			const background =
				options.background === 'layer' && target.layer.background
					? this._readColor(target.layer.background)
					: undefined;
			return { target: layerSnapshot, background };
		});

		this._validateBlendModes(layers.map(({ target }) => target));
		let baseBackground: RGBA | undefined;
		if (options.background === 'layer') {
			const manager = textmodifier.layers as typeof textmodifier.layers & { compositeBackground?: RGBA | null };
			if ('compositeBackground' in manager) {
				const color = manager.compositeBackground;
				if (color === null) {
					throw new Error('[textmode-export] SVG layer background requires a completed layer composite.');
				}
				baseBackground = color ? this._readColor(color) : undefined;
			} else if (!layers[0]?.target.visible) {
				throw new Error(
					"[textmode-export] SVG layer background with a hidden base layer requires a textmode.js version that exposes layers.compositeBackground. Use background: 'transparent' or a color, or upgrade textmode.js."
				);
			} else {
				baseBackground = layers[0]?.background;
			}
		}
		const explicitBackground = typeof options.background === 'object' ? options.background : undefined;
		return {
			width,
			height,
			layers,
			backdrop: explicitBackground ?? baseBackground,
			includeOutsideBackgrounds: options.background === 'layer',
		};
	}

	private _validateBlendModes(targets: readonly ResolvedLayerStackExportTarget[]): void {
		for (let index = 1; index < targets.length; index++) {
			const target = targets[index]!;
			if (!target.visible || target.opacity === 0) continue;
			const mode = target.blendMode;
			if (
				mode === LayerBlendMode.SUBTRACT ||
				mode === LayerBlendMode.DIVIDE ||
				(mode !== LayerBlendMode.NORMAL && resolveCSSBlendMode(mode) === undefined)
			) {
				const name = getLayerBlendModeName(mode)
					.replace(/([a-z])([A-Z])/g, '$1 $2')
					.toLowerCase();
				throw new Error(
					`[textmode-export] SVG export does not support the ${name} blend mode on layer "${target.id}". Use target: 'selected' for one layer or saveCanvas() for the composited image.`
				);
			}
		}
	}

	private _generateSelected(
		textmodifier: Textmodifier,
		options: SVGGenerationOptions,
		contentGenerator: SVGContentGenerator,
		dataExtractor: SVGDataExtractor
	): string {
		const target = resolveLayerExportTarget(textmodifier, options.layer);
		this._assertFontTarget(target);
		let background: RGBA | undefined;
		if (options.background === 'layer') {
			const value = target.layer.background;
			background = value ? this._readColor(value) : undefined;
		} else if (typeof options.background === 'object') {
			background = options.background;
		}

		const cellData = dataExtractor._extractSVGCellData(
			dataExtractor._extractFramebufferData(target.drawFramebuffer),
			target.grid
		);
		const svg = contentGenerator._generateSVGContent(
			cellData,
			target.grid,
			target.font as TextmodeFont,
			options,
			background,
			options.background === 'layer'
		);
		return contentGenerator._optimizeSVGContent(svg);
	}

	private _generateAll(
		textmodifier: Textmodifier,
		options: SVGGenerationOptions,
		contentGenerator: SVGContentGenerator,
		dataExtractor: SVGDataExtractor
	): string {
		const snapshot = this._snapshotStack(textmodifier, options);
		const layers: SVGStackLayerContent[] = snapshot.layers.map(({ target, background }) => {
			if (!target.visible) {
				return {
					target,
					fontSize: target.font.fontSize,
					background,
					content: '',
				};
			}

			const cells = dataExtractor._extractSVGCellData(
				dataExtractor._extractFramebufferData(target.drawFramebuffer),
				target.grid
			);
			return {
				target,
				fontSize: target.font.fontSize,
				background,
				content: contentGenerator._generateCellsContent(
					cells,
					target.grid,
					target.font as TextmodeFont,
					options
				),
			};
		});

		return new SVGStackComposer()._compose(
			snapshot.width,
			snapshot.height,
			layers,
			snapshot.backdrop,
			snapshot.includeOutsideBackgrounds
		);
	}

	/**
	 * Returns the viewport dimensions independently of layer content.
	 * ZIP capture uses this after drawing a frame. SVG generation validates the content.
	 */
	public _getDimensions(textmodifier: Textmodifier, options: SVGExportOptions = {}): SVGDimensions {
		const generationOptions = this._normalizeOptions(options);
		if (generationOptions.target === 'all') return this._getCanvasDimensions(textmodifier);

		const target = resolveLayerExportTarget(textmodifier, generationOptions.layer);
		this._validateCanvas(target.grid.width, target.grid.height);
		return { width: target.grid.width, height: target.grid.height };
	}

	/** Generates SVG content without saving it. The default target is the full layer stack. */
	public _generateSVG(textmodifier: Textmodifier, options: SVGExportOptions = {}): string {
		const generationOptions = this._normalizeOptions(options);
		const contentGenerator = new SVGContentGenerator();
		const dataExtractor = new SVGDataExtractor();
		return generationOptions.target === 'selected'
			? this._generateSelected(textmodifier, generationOptions, contentGenerator, dataExtractor)
			: this._generateAll(textmodifier, generationOptions, contentGenerator, dataExtractor);
	}

	/** Exports SVG content to a downloadable file. */
	public _saveSVG(textmodifier: Textmodifier, options: SVGExportOptions = {}): void {
		const generationOptions = this._normalizeOptions(options);
		const svg =
			generationOptions.target === 'selected'
				? this._generateSelected(
						textmodifier,
						generationOptions,
						new SVGContentGenerator(),
						new SVGDataExtractor()
					)
				: this._generateAll(textmodifier, generationOptions, new SVGContentGenerator(), new SVGDataExtractor());
		new FileHandler()._downloadFile(
			new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
			options.filename,
			'.svg'
		);
	}
}
