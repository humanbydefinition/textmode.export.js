import { TextmodeTileset } from 'textmode.js';
import type { TextmodeFont, TextmodeTilesetSourceData } from 'textmode.js';
import type {
	CanonicalTextmodeDocumentTilesetReference,
	TextmodeDocumentFontReference,
	TextmodeDocumentTilesetColorMode,
} from '@textmode/document';
import { identifyTileset } from '@textmode/document/tileset';
import { getFontReference } from './font-reference.js';

type CachedTilesetBase = {
	readonly id: `tileset-v1-sha256:${string}`;
	readonly name?: string;
};

const references = new WeakMap<TextmodeTilesetSourceData, CachedTilesetBase>();

/**
 * Determine whether a glyph source is a bitmap tileset rather than a vector SFNT font.
 *
 * Uses both `instanceof TextmodeTileset` and structural `sourceData.copyTilePixels` detection
 * so cross-realm or duplicate-module instances are classified reliably.
 *
 * @param source - Candidate font or tileset glyph atlas.
 * @returns `true` if `source` is a `TextmodeTileset`.
 *
 * @category JSON document data
 * @see {@link https://code.textmode.art/api/textmode.export.js/functions/isTilesetAtlas | isTilesetAtlas API reference}
 * @example
 * ```ts
 * if (isTilesetAtlas(t.layers.base.font)) {
 *   console.log(getTilesetReference(t.layers.base.font).id);
 * }
 * ```
 */
export function isTilesetAtlas(source: unknown): source is TextmodeTileset {
	if (!source || typeof source !== 'object') {
		return false;
	}
	if (source instanceof TextmodeTileset) {
		return true;
	}
	const candidate = source as { sourceData?: { copyTilePixels?: unknown } };
	return typeof candidate.sourceData?.copyTilePixels === 'function';
}

/**
 * Identify a loaded tileset once per immutable source and return an independent reference.
 *
 * @param tileset - Loaded `TextmodeTileset` instance.
 * @param colorMode - Tileset color rendering mode (`'remap'` or `'native'`). Defaults to `'remap'`.
 * @returns An independent canonical tileset reference.
 *
 * @category JSON document data
 * @see {@link https://code.textmode.art/api/textmode.export.js/functions/getTilesetReference | getTilesetReference API reference}
 * @example
 * ```ts
 * const reference = getTilesetReference(await t.loadTileset({ source: 'tiles.png', columns: 16, rows: 16 }));
 * console.log(reference.id);
 * ```
 */
export function getTilesetReference(
	tileset: TextmodeTileset,
	colorMode: TextmodeDocumentTilesetColorMode = 'remap'
): CanonicalTextmodeDocumentTilesetReference {
	const source = tileset.sourceData;
	if (!source || typeof source.copyTilePixels !== 'function') {
		throw new Error(
			'Tileset source data is unavailable. Update textmode.js to a version that provides TextmodeTileset.sourceData.'
		);
	}
	let base = references.get(source);
	if (!base) {
		const result = identifyTileset({
			tileWidth: source.tileWidth,
			tileHeight: source.tileHeight,
			characters: source.characters,
			tilePixels: source.copyTilePixels(),
			...(source.name !== undefined ? { name: source.name } : {}),
		});
		if (!result.ok) {
			throw new Error(`Cannot identify tileset (${result.error.code}): ${result.error.message}`);
		}
		base = Object.freeze({
			id: result.tileset.id,
			...(result.tileset.name !== undefined ? { name: result.tileset.name } : {}),
		});
		references.set(source, base);
	}
	return {
		...base,
		colorMode,
	};
}

/**
 * Discriminated portable glyph-source reference returned by {@link getGlyphSourceReference}.
 *
 * @category JSON document data
 * @see {@link https://code.textmode.art/api/textmode.export.js/type-aliases/GlyphSourceReference | GlyphSourceReference API reference}
 */
export type GlyphSourceReference =
	| { kind: 'font'; font: TextmodeDocumentFontReference }
	| { kind: 'tileset'; tileset: CanonicalTextmodeDocumentTilesetReference };

/**
 * Identify either a loaded SFNT {@link TextmodeFont} or bitmap {@link TextmodeTileset}.
 *
 * @param source - Loaded font or tileset glyph atlas.
 * @param options - Optional tileset color rendering mode.
 * @param options.colorMode - Tileset color mode (`'remap'` or `'native'`). Defaults to `'remap'`.
 * @returns A discriminated font or tileset reference.
 *
 * @category JSON document data
 * @see {@link https://code.textmode.art/api/textmode.export.js/functions/getGlyphSourceReference | getGlyphSourceReference API reference}
 * @example
 * ```ts
 * const ref = getGlyphSourceReference(t.layers.base.font, { colorMode: t.useTileColors() ? 'native' : 'remap' });
 * console.log(ref.kind);
 * ```
 */
export function getGlyphSourceReference(
	source: TextmodeFont | TextmodeTileset,
	options?: { colorMode?: TextmodeDocumentTilesetColorMode }
): GlyphSourceReference {
	if (isTilesetAtlas(source)) {
		return {
			kind: 'tileset',
			tileset: getTilesetReference(source, options?.colorMode ?? 'remap'),
		};
	}
	return {
		kind: 'font',
		font: getFontReference(source),
	};
}
