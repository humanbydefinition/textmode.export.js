// Main exports for the SVG export module
export { SVGExporter } from './SVGExporter.js';
export { SVGDataExtractor } from './SVGDataExtractor.js';
export { SVGContentGenerator } from './SVGContentGenerator.js';
export { SVGPathGenerator } from './SVGPathGenerator.js';

// Export types
export type {
	SVGExportOptions,
	SVGExportTarget,
	SVGGenerationOptions,
	SVGCellData,
	FramebufferData,
	RGBA,
	Position,
	CellPosition,
	CellTransform,
	GlyphPath,
} from './types.js';
