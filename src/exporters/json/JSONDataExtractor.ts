import type { TextmodeGrid } from 'textmode.js';
import type { TextmodeFont, TextmodeTileset } from 'textmode.js';
import { DataExtractor, resolveGlyphByEncodedValue, type ResolvedLayerExportTarget } from '../base/index.js';
import { pixelsToRGBA } from '../../utils/pixels.js';
import type { JSONCellData } from './types.js';

/**
 * Extracts structured cell data from the base textmode layer for JSON export.
 */
export class JSONDataExtractor extends DataExtractor {
	/**
	 * Extracts all base-layer cell data needed for JSON export.
	 *
	 * @param target The resolved layer target to extract data from
	 * @returns Row-major cell data for the current base layer
	 */
	public $extractCellData(target: ResolvedLayerExportTarget): JSONCellData[] {
		const framebufferData = this.$extractFramebufferData(target.drawFramebuffer);
		const cells: JSONCellData[] = [];
		const grid: TextmodeGrid = target.grid;
		const font: TextmodeFont | TextmodeTileset = target.font;
		let idx = 0;

		for (let y = 0; y < grid.rows; y++) {
			for (let x = 0; x < grid.cols; x++) {
				const pixelIdx = idx * 4;
				const encodedCharacterValue = this.$getEncodedCharacterValue(framebufferData.characterPixels, pixelIdx);
				const transform = this.$extractCellTransform(framebufferData.characterPixels, pixelIdx);
				const isCleared = encodedCharacterValue === 65535;
				const resolved = isCleared ? undefined : resolveGlyphByEncodedValue(font, encodedCharacterValue);
				const character = resolved?.character ?? ' ';
				let foreground = pixelsToRGBA(framebufferData.primaryColorPixels, pixelIdx);
				const background = pixelsToRGBA(framebufferData.secondaryColorPixels, pixelIdx);

				if (target.useTileColors) {
					if (isCleared || !resolved) {
						foreground = { r: 0, g: 0, b: 0, a: 0 };
					} else if (foreground.a === 0) {
						foreground = { r: 255, g: 255, b: 255, a: 255 };
					}
				}

				cells.push({
					x,
					y,
					character,
					foreground,
					background,
					transform: {
						invert: transform.isInverted,
						flipX: transform.flipHorizontal,
						flipY: transform.flipVertical,
						rotation: transform.rotation,
					},
				});

				idx++;
			}
		}

		return cells;
	}
}
