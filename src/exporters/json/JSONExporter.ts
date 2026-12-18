import type { Textmodifier, TextmodeLayer } from 'textmode.js';
import { LayerBlendMode } from 'textmode.js';
import {
	FileHandler,
	resolveLayerStackExportTargets,
	type ResolvedLayerExportTarget,
	type ResolvedLayerStackExportTarget,
} from '../base/index.js';
import { getFontReference } from './font-reference.js';
import { getTilesetReference, isTilesetAtlas } from './tileset-reference.js';
import { JSONDataExtractor } from './JSONDataExtractor.js';
import packageJson from '../../../package.json' with { type: 'json' };
import {
	TEXTMODE_DOCUMENT_FORMAT,
	TEXTMODE_DOCUMENT_FORMAT_VERSION,
	TEXTMODE_OBJECT_ROWS_ENCODING,
} from '@textmode/document';
import type { JSONCellData, JSONExportOptions, JSONGenerationOptions } from './types.js';
import type {
	TextmodeDocumentCellCollection,
	TextmodeDocumentColor,
	TextmodeDocumentMetadata,
	TextmodeDocumentGrid,
	TextmodeDocumentCell,
	TextmodeDocumentJSON,
	TextmodeDocumentLayer,
} from '@textmode/document';

const JSON_BLEND_MODE_NAMES: Readonly<Record<LayerBlendMode, string>> = {
	[LayerBlendMode.NORMAL]: 'normal',
	[LayerBlendMode.ADDITIVE]: 'additive',
	[LayerBlendMode.MULTIPLY]: 'multiply',
	[LayerBlendMode.SCREEN]: 'screen',
	[LayerBlendMode.SUBTRACT]: 'subtract',
	[LayerBlendMode.DARKEN]: 'darken',
	[LayerBlendMode.LIGHTEN]: 'lighten',
	[LayerBlendMode.OVERLAY]: 'overlay',
	[LayerBlendMode.SOFT_LIGHT]: 'softLight',
	[LayerBlendMode.HARD_LIGHT]: 'hardLight',
	[LayerBlendMode.COLOR_DODGE]: 'colorDodge',
	[LayerBlendMode.COLOR_BURN]: 'colorBurn',
	[LayerBlendMode.DIFFERENCE]: 'difference',
	[LayerBlendMode.EXCLUSION]: 'exclusion',
	[LayerBlendMode.HSL_HUE]: 'hslHue',
	[LayerBlendMode.HSL_SATURATION]: 'hslSaturation',
	[LayerBlendMode.HSL_COLOR]: 'hslColor',
	[LayerBlendMode.HSL_LUMINOSITY]: 'hslLuminosity',
	[LayerBlendMode.DIVIDE]: 'divide',
};

/**
 * Main JSON exporter for the textmode.js library.
 * Orchestrates structured selected-layer or layer-stack export and file download.
 */
export class JSONExporter {
	/**
	 * Applies default values to JSON export options.
	 *
	 * @param options User-provided options
	 * @returns Complete options with defaults applied
	 */
	private _applyDefaultOptions(options: JSONExportOptions): JSONGenerationOptions {
		return {
			target: options.target ?? 'all',
			pretty: options.pretty ?? true,
			colorMode: options.colorMode ?? 'hex',
			includeMetadata: options.includeMetadata ?? true,
			filename: options.filename,
			layer: options.layer,
		};
	}

	private _createMetadata(
		generationOptions: JSONGenerationOptions,
		createdAt: Date
	): TextmodeDocumentMetadata | undefined {
		return generationOptions.includeMetadata
			? {
					createdAt: createdAt.toISOString(),
					generator: {
						name: 'textmode.export.js',
						version: packageJson.version,
					},
				}
			: undefined;
	}

	/**
	 * Converts an RGBA color to the configured JSON representation.
	 *
	 * @param color Source color
	 * @param colorMode Output color mode
	 * @returns JSON-ready color value
	 */
	private _formatColor(
		color: JSONCellData['foreground'],
		colorMode: JSONGenerationOptions['colorMode']
	): TextmodeDocumentColor {
		if (colorMode === 'rgba') {
			return { ...color };
		}

		const hex = [color.r, color.g, color.b, color.a]
			.map((channel) => channel.toString(16).padStart(2, '0'))
			.join('');
		return `#${hex}`;
	}

	/**
	 * Creates the row-based cell encoding.
	 *
	 * @param cells Extracted cell data
	 * @param cols Number of grid columns
	 * @param rows Number of grid rows
	 * @param colorMode Configured color mode
	 * @returns Readable row-based cell structure
	 */
	private _createObjectRowsCells(
		cells: JSONCellData[],
		cols: number,
		rows: number,
		colorMode: JSONGenerationOptions['colorMode']
	): TextmodeDocumentCellCollection {
		const rowCollections: TextmodeDocumentCell[][] = [];

		for (let y = 0; y < rows; y++) {
			const rowStart = y * cols;
			const rowCells = cells.slice(rowStart, rowStart + cols).map((cell) => ({
				x: cell.x,
				y: cell.y,
				character: cell.character,
				foreground: this._formatColor(cell.foreground, colorMode),
				background: this._formatColor(cell.background, colorMode),
				transform: { ...cell.transform },
			}));

			rowCollections.push(rowCells);
		}

		return {
			encoding: TEXTMODE_OBJECT_ROWS_ENCODING,
			rows: rowCollections,
		};
	}

	private _createLayerGrid(target: ResolvedLayerExportTarget): TextmodeDocumentGrid {
		return {
			cols: target.grid.cols,
			rows: target.grid.rows,
			cellWidth: target.grid.cellWidth,
			cellHeight: target.grid.cellHeight,
		};
	}

	private _createLayerCells(
		target: ResolvedLayerExportTarget,
		generationOptions: JSONGenerationOptions
	): TextmodeDocumentCellCollection {
		const cells = new JSONDataExtractor().$extractCellData(target);
		return this._createObjectRowsCells(cells, target.grid.cols, target.grid.rows, generationOptions.colorMode);
	}

	private _createStackLayer(
		target: ResolvedLayerStackExportTarget,
		generationOptions: JSONGenerationOptions
	): TextmodeDocumentLayer {
		const glyphSource = isTilesetAtlas(target.font)
			? { tileset: getTilesetReference(target.font, target.useTileColors ? 'native' : 'remap') }
			: { font: getFontReference(target.font) };

		return {
			id: target.id,
			...glyphSource,
			visible: target.visible,
			opacity: target.opacity,
			blendMode: JSON_BLEND_MODE_NAMES[target.blendMode],
			offsetX: target.offsetX,
			offsetY: target.offsetY,
			rotationZ: target.rotationZ,
			grid: this._createLayerGrid(target),
			cells: this._createLayerCells(target, generationOptions),
		};
	}

	/**
	 * Generates structured JSON document data without serializing it.
	 *
	 * @param textmodifier The Textmodifier instance to extract data from
	 * @param options Export options
	 * @returns Structured JSON document for the selected layer or layer stack
	 */
	public $generateJSONData(
		textmodifier: Textmodifier,
		options: JSONExportOptions = {},
		createdAt: Date = new Date(),
		resolveId?: (layer: TextmodeLayer, defaultId: string) => string
	): TextmodeDocumentJSON {
		const generationOptions = this._applyDefaultOptions(options);
		const metadata = this._createMetadata(generationOptions, createdAt);

		const targets = resolveLayerStackExportTargets(
			textmodifier,
			generationOptions.target === 'selected' ? [generationOptions.layer ?? textmodifier.layers.base] : undefined
		);
		return {
			format: TEXTMODE_DOCUMENT_FORMAT,
			formatVersion: TEXTMODE_DOCUMENT_FORMAT_VERSION,
			...(metadata ? { metadata } : {}),
			frames: [
				{
					durationMs: 100,
					layers: targets.map((target) =>
						this._createStackLayer(
							{ ...target, id: resolveId?.(target.layer, target.id) ?? target.id },
							generationOptions
						)
					),
				},
			],
		};
	}

	/**
	 * Generates the serialized JSON string for the selected layer or layer stack.
	 *
	 * @param textmodifier The Textmodifier instance to extract data from
	 * @param options Export options
	 * @returns Serialized JSON string
	 */
	public $generateJSONString(
		textmodifier: Textmodifier,
		options: JSONExportOptions = {},
		createdAt: Date = new Date()
	): string {
		const generationOptions = this._applyDefaultOptions(options);
		const data = this.$generateJSONData(textmodifier, generationOptions, createdAt);
		const indentation =
			typeof generationOptions.pretty === 'number' ? generationOptions.pretty : generationOptions.pretty ? 2 : 0;
		return JSON.stringify(data, null, indentation);
	}

	/**
	 * Exports the generated JSON to a downloadable file.
	 *
	 * @param textmodifier The Textmodifier instance to extract data from
	 * @param options Export options
	 */
	public $saveJSON(textmodifier: Textmodifier, options: JSONExportOptions = {}): void {
		const generationOptions = this._applyDefaultOptions(options);
		new FileHandler().$downloadFile(
			new Blob([this.$generateJSONString(textmodifier, generationOptions)], {
				type: 'application/json;charset=utf-8',
			}),
			generationOptions.filename,
			'.json'
		);
	}
}
