import type { TextmodeFont, TextmodeFontSourceData } from 'textmode.js';
import type { TextmodeDocumentFontReference } from '@textmode/document';
import { identifySfntFont } from '@textmode/document/font';

const references = new WeakMap<TextmodeFontSourceData, TextmodeDocumentFontReference>();

/**
 * Identify a loaded font once per immutable source and return an independent reference.
 *
 * @param font - Loaded font whose source bytes identify it in the document.
 * @returns A copy of the font reference that you can edit without changing the cached identity.
 *
 * @example
 * ```ts
 * const reference = getFontReference(await t.loadFont('font.ttf'));
 * console.log(reference.id);
 * ```
 *
 * @category JSON document data
 */
export function getFontReference(font: TextmodeFont): TextmodeDocumentFontReference {
	const candidate = font as unknown as { sourceData?: { copyBytes?: unknown; copyTilePixels?: unknown } };
	if (typeof candidate?.sourceData?.copyTilePixels === 'function') {
		throw new Error(
			'Cannot compute an SFNT font reference for a TextmodeTileset. Use getTilesetReference() or getGlyphSourceReference() instead.'
		);
	}
	const source = font.sourceData;
	if (!source || typeof source.copyBytes !== 'function')
		throw new Error(
			'Font source data is unavailable. Update textmode.js to a version that provides TextmodeFont.sourceData.'
		);
	let reference = references.get(source);
	if (!reference) {
		const result = identifySfntFont(source.copyBytes());
		if (!result.ok) throw new Error(`Cannot identify font (${result.error.code}): ${result.error.message}`);
		reference = Object.freeze({ ...result.font });
		references.set(source, reference);
	}
	return { ...reference };
}
