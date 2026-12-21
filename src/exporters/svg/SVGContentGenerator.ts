import type { RGBA, SVGCellData, SVGGenerationOptions } from './types.js';
import { SVGPathGenerator } from './SVGPathGenerator.js';
import type { TextmodeGrid } from 'textmode.js';
import type { GlyphData, TextmodeFont } from 'textmode.js';
import { resolveGlyphByEncodedValue } from '../base/index.js';

function paintAttributes(color: RGBA, kind: 'fill' | 'stroke'): string {
	const { r, g, b, a } = color;
	if (![r, g, b, a].every((channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255)) {
		throw new TypeError('[textmode-export] SVG colors must have integer RGBA channels from 0 to 255.');
	}
	const hex = [r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('');
	return `${kind}="#${hex}" ${kind}-opacity="${a / 255}"`;
}

/**
 * Generates SVG content and markup from processed cell data.
 * This class handles the creation of SVG elements, groups, and styling.
 */
export class SVGContentGenerator {
	private _pathGenerator: SVGPathGenerator;

	constructor() {
		this._pathGenerator = new SVGPathGenerator();
	}

	/**
	 * Generates the SVG header with metadata
	 *
	 * @param gridInfo Grid dimensions
	 * @returns SVG header string
	 */
	public _generateSVGHeader(gridInfo: TextmodeGrid): string {
		const { width, height } = gridInfo;
		return `<?xml version="1.0" encoding="UTF-8"?><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><title>textmode.js sketch</title>`;
	}

	/**
	 * Generates the SVG footer
	 *
	 * @returns SVG footer string
	 */
	public _generateSVGFooter(): string {
		return '</g></svg>';
	}

	/**
	 * Generates SVG transform attribute string
	 *
	 * @param cellData Cell data with transform information
	 * @param gridInfo Grid information for center calculations
	 * @returns Transform attribute string or empty string
	 */
	private _generateTransformAttribute(cellData: SVGCellData, gridInfo: TextmodeGrid): string {
		const { transform, position } = cellData;

		if (!transform.flipHorizontal && !transform.flipVertical && !transform.rotation) {
			return '';
		}

		const centerX = position.cellX + gridInfo.cellWidth / 2;
		const centerY = position.cellY + gridInfo.cellHeight / 2;
		const transforms: string[] = [];

		if (transform.flipHorizontal || transform.flipVertical) {
			const sx = transform.flipHorizontal ? -1 : 1;
			const sy = transform.flipVertical ? -1 : 1;
			transforms.push(`translate(${centerX} ${centerY})scale(${sx} ${sy})translate(${-centerX} ${-centerY})`);
		}

		if (transform.rotation) {
			transforms.push(`rotate(${transform.rotation} ${centerX} ${centerY})`);
		}

		return ` transform="${transforms.join(' ')}"`;
	}

	/**
	 * Generates background rectangle for a cell
	 *
	 * @param cellData Cell data
	 * @param gridInfo Grid information
	 * @param options SVG generation options
	 * @returns Background rectangle SVG string or empty string
	 */
	private _generateCellBackground(
		cellData: SVGCellData,
		gridInfo: TextmodeGrid,
		options: SVGGenerationOptions
	): string {
		if (!options.includeBackgroundRectangles || cellData.secondaryColor.a === 0) return '';

		const { position } = cellData;
		const paint = paintAttributes(cellData.secondaryColor, options.drawMode === 'stroke' ? 'stroke' : 'fill');

		return options.drawMode === 'stroke'
			? `<rect x="${position.cellX}" y="${position.cellY}" width="${gridInfo.cellWidth}" height="${gridInfo.cellHeight}" ${paint} fill="none" stroke-width="${options.strokeWidth}"/>`
			: `<rect x="${position.cellX}" y="${position.cellY}" width="${gridInfo.cellWidth}" height="${gridInfo.cellHeight}" ${paint}/>`;
	}

	/**
	 * Generates character path element for a cell
	 *
	 * @param cellData Cell data
	 * @param gridInfo Grid information
	 * @param fontInfo Font information
	 * @param options SVG generation options
	 * @returns Character path SVG string
	 */
	private _generateCharacterPath(
		cellData: SVGCellData,
		gridInfo: TextmodeGrid,
		fontInfo: TextmodeFont,
		options: SVGGenerationOptions
	): string {
		const glyph = resolveGlyphByEncodedValue(fontInfo, cellData.encodedGlyphSlot);
		if (!glyph) return '';

		const pathData = this._pathGenerator._generatePositionedCharacterPath(
			glyph.character,
			fontInfo,
			cellData.position.cellX,
			cellData.position.cellY,
			gridInfo.cellWidth,
			gridInfo.cellHeight,
			fontInfo.fontSize,
			glyph.glyphData as GlyphData
		);

		if (!pathData) return '';

		const paint = paintAttributes(cellData.primaryColor, options.drawMode === 'stroke' ? 'stroke' : 'fill');

		return options.drawMode === 'stroke'
			? `<path d="${pathData}" ${paint} stroke-width="${options.strokeWidth}" fill="none"/>`
			: `<path d="${pathData}" ${paint}/>`;
	}

	/**
	 * Generates complete SVG content for a single cell
	 *
	 * @param cellData Cell data
	 * @param gridInfo Grid information
	 * @param fontInfo Font information
	 * @param options SVG generation options
	 * @returns Complete cell SVG content
	 */
	public _generateCellContent(
		cellData: SVGCellData,
		gridInfo: TextmodeGrid,
		fontInfo: TextmodeFont,
		options: SVGGenerationOptions,
		skipBackground = false
	): string {
		const parts: string[] = [];

		// Add background rectangle
		const background = skipBackground ? '' : this._generateCellBackground(cellData, gridInfo, options);
		if (background) parts.push(background);

		// Add character path with optional transform
		const path = this._generateCharacterPath(cellData, gridInfo, fontInfo, options);
		if (path) {
			const transformAttr = this._generateTransformAttribute(cellData, gridInfo);
			parts.push(transformAttr ? `<g${transformAttr}>${path}</g>` : path);
		}

		return parts.join('');
	}

	/** Generates the legacy cell body without adding an SVG document wrapper. */
	public _generateCellsContent(
		cellDataArray: SVGCellData[],
		grid: TextmodeGrid,
		fontInfo: TextmodeFont,
		options: SVGGenerationOptions,
		background?: RGBA,
		skipClearedBackground = false
	): string {
		const parts: string[] = [];
		for (const cellData of cellDataArray) {
			const cellColor = cellData.secondaryColor;
			const redundantClear =
				skipClearedBackground &&
				background !== undefined &&
				background.a > 0 &&
				cellData.encodedGlyphSlot === 65535 &&
				cellColor.r === background.r &&
				cellColor.g === background.g &&
				cellColor.b === background.b &&
				cellColor.a === background.a;
			parts.push(this._generateCellContent(cellData, grid, fontInfo, options, redundantClear));
		}
		return parts.join('');
	}

	/**
	 * Generates the complete SVG content from cell data
	 *
	 * @param cellDataArray Array of cell data
	 * @param grid Grid information
	 * @param fontInfo Font information
	 * @param options SVG generation options
	 * @returns Complete SVG string
	 */
	public _generateSVGContent(
		cellDataArray: SVGCellData[],
		grid: TextmodeGrid,
		fontInfo: TextmodeFont,
		options: SVGGenerationOptions,
		background?: RGBA,
		skipClearedBackground = false
	): string {
		const parts = [this._generateSVGHeader(grid), '<g id="ascii-cells">'];
		if (background && background.a > 0) {
			parts.push(`<rect width="${grid.width}" height="${grid.height}" ${paintAttributes(background, 'fill')}/>`);
		}

		parts.push(
			this._generateCellsContent(cellDataArray, grid, fontInfo, options, background, skipClearedBackground)
		);

		parts.push(this._generateSVGFooter());
		return parts.join('');
	}

	/**
	 * Optimizes SVG content by removing empty elements and unnecessary whitespace
	 *
	 * @param svgContent Raw SVG content
	 * @returns Optimized SVG content
	 */
	public _optimizeSVGContent(svgContent: string): string {
		return svgContent
			.replace(/\s+/g, ' ') // Collapse whitespace
			.replace(/> </g, '><'); // Remove spaces between tags
	}
}
