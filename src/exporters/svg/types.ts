import type { LayerExportOptions } from '../base/LayerTarget.js';
import type { color } from 'textmode.js';

/**
 * RGBA color representation.
 */
export interface RGBA {
	r: number;
	g: number;
	b: number;
	a: number;
}

/**
 * 2D position coordinates.
 */
export interface Position {
	x: number;
	y: number;
}

/**
 * Cell position in grid coordinates.
 */
export interface CellPosition {
	x: number;
	y: number;
	cellX: number;
	cellY: number;
}

/**
 * Cell transformation data.
 */
export interface CellTransform {
	isInverted: boolean;
	flipHorizontal: boolean;
	flipVertical: boolean;
	rotation: number;
}

/**
 * Complete data for a single SVG cell.
 */
export interface SVGCellData {
	encodedGlyphSlot: number;
	primaryColor: RGBA;
	secondaryColor: RGBA;
	transform: CellTransform;
	position: CellPosition;
}

/**
 * Selects either one layer's legacy SVG or the complete managed layer stack.
 *
 * @category Layer data export
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/SVGExportTarget | SVGExportTarget API reference}
 */
export type SVGExportTarget = 'selected' | 'all';

/**
 * Framebuffer data extracted for SVG generation.
 */
export interface FramebufferData {
	characterPixels: Uint8Array;
	primaryColorPixels: Uint8Array;
	secondaryColorPixels: Uint8Array;
}

/**
 * Options for exporting the textmode content to SVG format.
 *
 * @category Layer data export
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/SVGExportOptions | SVGExportOptions API reference}
 */
export type SVGExportOptions = LayerExportOptions & {
	/**
	 * Selects the export scope. Defaults to `'all'`. In all mode, `layer` is ignored and
	 * the canvas backing-store dimensions define the SVG viewport. Use `'selected'` to
	 * keep the legacy single-layer crop and styling; it defaults to the base layer. Every
	 * exported layer must use a `TextmodeFont`; SVG export rejects tileset layers.
	 */
	target?: SVGExportTarget;

	/**
	 * The filename to save the SVG file as.
	 *
	 * If not provided, a default filename is used.
	 */
	filename?: string;

	/**
	 * Canvas backdrop. Defaults to `'transparent'`. In selected mode, `'layer'` uses
	 * that layer's explicit background. In all mode, it uses the base layer background
	 * and each user layer's background outside its transformed grid. When supported,
	 * it uses the backdrop from the most recent completed composite. Older renderer
	 * versions require a visible base layer for this option. A TextmodeColor
	 * supplies one backdrop behind the selected layer or the full stack. This is
	 * independent of cell backgrounds.
	 */
	background?: 'transparent' | 'layer' | color.TextmodeColor;

	/**
	 * Whether to include cell background rectangles in the SVG output. This does not
	 * remove an explicit or layer backdrop or outside-grid layer backgrounds.
	 *
	 * When `false`, cell rectangles are omitted; an explicit backdrop still applies.
	 *
	 * Defaults to `true`.
	 */
	includeBackgroundRectangles?: boolean;

	/**
	 * The drawing mode for ASCII characters.
	 *
	 * When set to `'fill'`, characters are rendered as filled shapes.
	 *
	 * When set to `'stroke'`, characters are rendered as outlines.
	 *
	 * Defaults to `'fill'`.
	 */
	drawMode?: 'fill' | 'stroke';

	/**
	 * The stroke width to use when drawMode is set to `'stroke'`. It must be finite and
	 * nonnegative in stroke mode; zero is valid.
	 *
	 * Defaults to `1.0`.
	 */
	strokeWidth?: number;
};

/**
 * Path object interface for character glyphs.
 */
export interface GlyphPath {
	getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
	toSVG(): string;
}

/**
 * Internal options used by SVG generation (with all defaults applied).
 */
export interface SVGGenerationOptions {
	target: SVGExportTarget;
	includeBackgroundRectangles: boolean;
	drawMode: 'fill' | 'stroke';
	strokeWidth: number;
	background: 'transparent' | 'layer' | RGBA;
	filename?: string;
	layer?: LayerExportOptions['layer'];
}
