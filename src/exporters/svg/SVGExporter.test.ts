// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import type { Textmodifier } from 'textmode.js';
import type { TextmodeLayer } from 'textmode.js';
import { LayerBlendMode } from 'textmode.js';
import { SVGExporter } from './SVGExporter.js';

function createTextmodifierMock(): Textmodifier & { testLayer: TextmodeLayer } {
	// textmode.js stores glyph identity colors in the framebuffer.
	// The exporter resolves these encoded values through font.characters[*].color.
	const characterPixels = Uint8Array.from([
		// Row 0: 'A' at x=0, 'B' at x=1
		1,
		0,
		0,
		0, // encoded color for 'A'
		2,
		0,
		0,
		0, // encoded color for 'B'
	]);
	const primaryColorPixels = Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255]);
	const secondaryColorPixels = Uint8Array.from([0, 0, 0, 255, 0, 0, 255, 128]);
	const userCharacterPixels = Uint8Array.from([2, 0, 0, 0, 1, 0, 0, 0]);
	const userPrimaryColorPixels = Uint8Array.from([10, 20, 30, 255, 40, 50, 60, 255]);
	const userSecondaryColorPixels = Uint8Array.from([70, 80, 90, 255, 100, 110, 120, 255]);

	// Minimal glyph data for SVG path generation
	const glyphDataA = {
		noc: 1,
		xMin: 0,
		yMin: 0,
		xMax: 500,
		yMax: 700,
		endPts: [3],
		flags: [1, 1, 1, 1],
		xs: [0, 500, 500, 0],
		ys: [0, 0, 700, 700],
		advanceWidth: 500,
	};

	const glyphDataB = {
		noc: 1,
		xMin: 0,
		yMin: 0,
		xMax: 250,
		yMax: 700,
		endPts: [3],
		flags: [1, 1, 1, 1],
		xs: [0, 250, 250, 0],
		ys: [0, 0, 700, 700],
		advanceWidth: 250,
	};

	const grid = {
		cols: 2,
		rows: 1,
		cellWidth: 8,
		cellHeight: 16,
		width: 16,
		height: 16,
	};
	const font = {
		characters: [
			{ character: 'A', color: [1 / 255, 0, 0], glyphData: glyphDataA },
			{ character: 'B', color: [2 / 255, 0, 0], glyphData: glyphDataB },
		],
		characterMap: new Map([
			['A', { character: 'A', color: [1 / 255, 0, 0], glyphData: glyphDataA }],
			['B', { character: 'B', color: [2 / 255, 0, 0], glyphData: glyphDataB }],
		]),
		fontSize: 16,
		font: {
			head: { unitsPerEm: 1000 },
			hhea: { ascender: 800 },
		},
	};
	const createLayer = (
		layerCharacterPixels: Uint8Array,
		layerPrimaryColorPixels: Uint8Array,
		layerSecondaryColorPixels: Uint8Array
	): TextmodeLayer =>
		({
			isVisible: () => true,
			opacity: () => 1,
			blendMode: () => LayerBlendMode.NORMAL,
			offset: () => ({ x: 0, y: 0 }),
			rotateZ: () => 0,
			background: null,
			grid,
			font,
			drawFramebuffer: {
				readPixels: (attachment: number) => {
					switch (attachment) {
						case 0:
							return layerCharacterPixels;
						case 1:
							return layerPrimaryColorPixels;
						case 2:
							return layerSecondaryColorPixels;
						default:
							throw new Error(`Unexpected attachment ${attachment}`);
					}
				},
			},
		}) as unknown as TextmodeLayer;

	const baseLayer = createLayer(characterPixels, primaryColorPixels, secondaryColorPixels);
	const userLayer = createLayer(userCharacterPixels, userPrimaryColorPixels, userSecondaryColorPixels);

	return {
		width: 16,
		height: 16,
		grid: {
			cols: 2,
			rows: 1,
			cellWidth: 8,
			cellHeight: 16,
			width: 16,
			height: 16,
		},
		font,
		layers: {
			base: baseLayer,
			all: [userLayer],
		},
		testLayer: userLayer,
	} as unknown as Textmodifier & { testLayer: TextmodeLayer };
}

describe('SVGExporter', () => {
	it('defaults to all managed layers, uses canvas dimensions, and ignores layer in all mode', () => {
		const t = createTextmodifierMock();
		Object.defineProperty(t, 'width', { value: 31, configurable: true });
		Object.defineProperty(t, 'height', { value: 27, configurable: true });
		const exporter = new SVGExporter();
		const implicit = exporter.$generateSVG(t);
		const explicit = exporter.$generateSVG(t, { target: 'all', layer: {} as TextmodeLayer });
		const document = new DOMParser().parseFromString(implicit, 'image/svg+xml');

		expect(implicit).toBe(explicit);
		expect(document.querySelector('parsererror')).toBeNull();
		expect(document.documentElement.getAttribute('width')).toBe('31');
		expect(document.documentElement.getAttribute('height')).toBe('27');
		expect(document.documentElement.getAttribute('viewBox')).toBe('0 0 31 27');
		expect(document.querySelectorAll('title')).toHaveLength(1);
		expect(document.querySelectorAll('svg svg')).toHaveLength(0);
		expect(Array.from(document.querySelectorAll('g[data-layer-id]'), (layer) => layer.id)).toEqual([
			'textmode-base',
			'textmode-layer-1',
		]);
	});

	it('preserves selected-layer markup and uses the base layer when no layer is supplied', () => {
		const t = createTextmodifierMock();
		const svg = new SVGExporter().$generateSVG(t, { target: 'selected' });
		expect(svg).toMatchInlineSnapshot(
			`"<?xml version="1.0" encoding="UTF-8"?><svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><title>textmode.js sketch</title><g id="ascii-cells"><rect x="0" y="0" width="8" height="16" fill="#000000" fill-opacity="1"/><path d="M0.00,12.80L8.00,12.80L8.00,1.60L0.00,1.60Z" fill="#ff0000" fill-opacity="1"/><rect x="8" y="0" width="8" height="16" fill="#0000ff" fill-opacity="0.5019607843137255"/><path d="M10.00,12.80L14.00,12.80L14.00,1.60L10.00,1.60Z" fill="#00ff00" fill-opacity="1"/></g></svg>"`
		);
		expect(svg).toContain('<svg width="16" height="16" viewBox="0 0 16 16"');
		expect(svg).toContain('<g id="ascii-cells">');
		expect(svg).not.toContain('textmode-scene');
	});

	it('rejects tileset layers before reading pixels in selected and full-stack SVG exports', () => {
		const t = createTextmodifierMock();
		const tileset = { sourceData: { copyTilePixels: () => new Uint8Array() } };
		Object.defineProperty(t.testLayer, 'font', { value: tileset, configurable: true });
		vi.spyOn(t.testLayer, 'isVisible').mockReturnValue(false);
		const baseRead = vi.spyOn(t.layers.base.drawFramebuffer!, 'readPixels');
		const userLayerRead = vi.spyOn(t.testLayer.drawFramebuffer!, 'readPixels');
		const exporter = new SVGExporter();
		const layerError =
			'[textmode-export] SVG export only supports TextmodeFont layers; layer "layer-1" uses a TextmodeTileset.';

		expect(() => exporter.$generateSVG(t)).toThrow(layerError);
		expect(() => exporter.$generateSVG(t, { target: 'selected', layer: t.testLayer })).toThrow(layerError);
		expect(baseRead).not.toHaveBeenCalled();
		expect(userLayerRead).not.toHaveBeenCalled();

		Object.defineProperty(t.layers.base, 'font', { value: tileset, configurable: true });
		expect(exporter.$getDimensions(t)).toEqual({ width: t.width, height: t.height });
		expect(exporter.$getDimensions(t, { target: 'selected' })).toEqual({
			width: t.layers.base.grid!.width,
			height: t.layers.base.grid!.height,
		});
		expect(() => exporter.$generateSVG(t, { target: 'selected' })).toThrow(
			'[textmode-export] SVG export only supports TextmodeFont layers; layer "base" uses a TextmodeTileset.'
		);
		expect(baseRead).not.toHaveBeenCalled();
	});

	it('rejects invalid targets and draw controls before reading any pixels', () => {
		const t = createTextmodifierMock();
		const readPixels = vi.spyOn(t.layers.base.drawFramebuffer!, 'readPixels');
		const exporter = new SVGExporter();

		for (const options of [
			{ target: null },
			{ target: 'current' },
			{ drawMode: 'outline' },
			{ includeBackgroundRectangles: 'yes' },
			{ drawMode: 'stroke', strokeWidth: Number.NaN },
			{ drawMode: 'stroke', strokeWidth: -1 },
		]) {
			expect(() => exporter.$generateSVG(t, options as never)).toThrow(TypeError);
		}
		expect(readPixels).not.toHaveBeenCalled();
		expect(() => exporter.$generateSVG(t, { drawMode: 'fill', strokeWidth: Number.NaN })).not.toThrow();
		expect(() => exporter.$generateSVG(t, { drawMode: 'stroke', strokeWidth: 0 })).not.toThrow();
		expect(readPixels).toHaveBeenCalled();
	});

	it('rejects contributing subtract and divide modes before readback, but keeps zero-opacity metadata', () => {
		const t = createTextmodifierMock();
		const layer = t.testLayer;
		const readPixels = vi.spyOn(layer.drawFramebuffer!, 'readPixels');
		vi.spyOn(layer, 'blendMode').mockReturnValue(LayerBlendMode.DIVIDE);
		const exporter = new SVGExporter();
		expect(() => exporter.$generateSVG(t)).toThrow(
			'[textmode-export] SVG export does not support the divide blend mode on layer "layer-1". Use target: \'selected\' for one layer or saveCanvas() for the composited image.'
		);
		expect(readPixels).not.toHaveBeenCalled();

		vi.spyOn(layer, 'opacity').mockReturnValue(0);
		const svg = exporter.$generateSVG(t);
		expect(svg).toContain('data-blend-mode="divide"');
		expect(svg).toContain('opacity="0"');
	});

	it('keeps hidden layer metadata without reading stale framebuffers and forces base blend to normal', () => {
		const t = createTextmodifierMock();
		const baseRead = vi.spyOn(t.layers.base.drawFramebuffer!, 'readPixels');
		const hiddenRead = vi.spyOn(t.testLayer.drawFramebuffer!, 'readPixels');
		vi.spyOn(t.layers.base, 'blendMode').mockReturnValue(LayerBlendMode.DIVIDE);
		vi.spyOn(t.testLayer, 'isVisible').mockReturnValue(false);
		vi.spyOn(t.testLayer, 'blendMode').mockReturnValue(LayerBlendMode.SUBTRACT);

		const svg = new SVGExporter().$generateSVG(t);
		const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
		expect(document.querySelector('#textmode-base')?.getAttribute('data-blend-mode')).toBe('divide');
		expect(document.querySelector('#textmode-base')?.getAttribute('style')).toBeNull();
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('display')).toBe('none');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('data-visible')).toBe('false');
		expect(baseRead).toHaveBeenCalledTimes(3);
		expect(hiddenRead).not.toHaveBeenCalled();
	});

	it('records transformed layer placement and applies layer backgrounds outside the grid', () => {
		const t = createTextmodifierMock();
		Object.defineProperty(t, 'height', { value: 24, configurable: true });
		Object.defineProperty(t.layers.base, 'background', { value: { r: 8, g: 12, b: 28, a: 128 } });
		Object.defineProperty(t.testLayer, 'background', { value: { r: 100, g: 40, b: 20, a: 255 } });
		vi.spyOn(t.testLayer, 'offset').mockReturnValue({ x: 2, y: 3 });
		vi.spyOn(t.testLayer, 'rotateZ').mockReturnValue(30);

		const svg = new SVGExporter().$generateSVG(t, { background: 'layer' });
		const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
		expect(svg).toContain('<rect id="textmode-scene-backdrop"');
		expect(svg).toContain('fill="#080c1c" fill-opacity="0.5019607843137255"');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('data-offset-x')).toBe('2');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('data-rotation-z')).toBe('30');
		expect(svg).toContain('translate(2 5) rotate(-30 8 8)');
		expect(svg).toContain('fill-rule="evenodd"');
	});

	it('uses the completed composite backdrop, including a transparent backdrop, for a hidden base', () => {
		const t = createTextmodifierMock();
		vi.spyOn(t.layers.base, 'isVisible').mockReturnValue(false);
		Object.defineProperty(t.layers, 'compositeBackground', {
			value: { r: 0, g: 0, b: 0, a: 0 },
			configurable: true,
		});
		const svg = new SVGExporter().$generateSVG(t, { background: 'layer' });
		expect(svg).toContain('id="textmode-scene-backdrop"');
		expect(svg).toContain('fill="#000000" fill-opacity="0"');
	});

	it('requires a completed composite when the backdrop API is available', () => {
		const t = createTextmodifierMock();
		Object.defineProperty(t.layers, 'compositeBackground', { value: null });
		expect(() => new SVGExporter().$generateSVG(t, { background: 'layer' })).toThrow(
			'requires a completed layer composite'
		);
	});

	it('generates an SVG containing the correct characters', () => {
		const exporter = new SVGExporter();
		const svg = exporter.$generateSVG(createTextmodifierMock(), { target: 'selected' });

		// Basic structure checks
		expect(svg).toContain('<?xml version="1.0"');
		expect(svg).toContain('<svg');
		expect(svg).toContain('</svg>');

		// Both cells should produce path data (two <path> elements)
		const pathMatches = svg.match(/<path/g);
		expect(pathMatches).not.toBeNull();
		expect(pathMatches!.length).toBe(2);

		// Both cells should produce background rectangles
		const rectMatches = svg.match(/<rect/g);
		expect(rectMatches).not.toBeNull();
		expect(rectMatches!.length).toBe(2);

		// The SVG exporter resolves encoded framebuffer values through glyph colors.
		// Value 1 must use glyph A at x=0, and value 2 must use glyph B centered at x=10.
		expect(svg).toContain('M0.00,12.80');
		expect(svg).toContain('M10.00,12.80');
	});

	it('includes background rectangles by default', () => {
		const exporter = new SVGExporter();
		const svg = exporter.$generateSVG(createTextmodifierMock(), { target: 'selected' });
		expect(svg).toContain('<rect');
	});

	it('preserves distinct glyph colors and alpha as SVG-compatible paint attributes', () => {
		const t = createTextmodifierMock();
		const framebuffer = t.layers.base.drawFramebuffer!;
		const originalRead = framebuffer.readPixels;
		vi.spyOn(framebuffer, 'readPixels').mockImplementation((attachment) =>
			attachment === 1 ? Uint8Array.from([255, 0, 0, 128, 0, 255, 0, 0]) : originalRead(attachment)
		);
		const svg = new SVGExporter().$generateSVG(t, { target: 'selected' });
		const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
		const paths = Array.from(document.querySelectorAll('path'));
		const rects = Array.from(document.querySelectorAll('rect'));
		expect(paths.map((path) => [path.getAttribute('fill'), path.getAttribute('fill-opacity')])).toEqual([
			['#ff0000', String(128 / 255)],
			['#00ff00', '0'],
		]);
		expect(rects.map((rect) => [rect.getAttribute('fill'), rect.getAttribute('fill-opacity')])).toEqual([
			['#000000', '1'],
			['#0000ff', String(128 / 255)],
		]);
		expect(svg).not.toContain('rgba(');
	});

	it('exports a selected layer background without painting its cleared cells twice', () => {
		const t = createTextmodifierMock();
		Object.defineProperty(t.layers.base, 'background', {
			value: { r: 8, g: 12, b: 28, a: 128 },
			configurable: true,
		});
		const framebuffer = t.layers.base.drawFramebuffer!;
		const originalRead = framebuffer.readPixels;
		vi.spyOn(framebuffer, 'readPixels').mockImplementation((attachment) => {
			if (attachment === 0) return Uint8Array.from([255, 255, 0, 0, 2, 0, 0, 0]);
			if (attachment === 2) return Uint8Array.from([8, 12, 28, 128, 200, 100, 50, 128]);
			return originalRead(attachment);
		});
		const exporter = new SVGExporter();
		const svg = exporter.$generateSVG(t, { target: 'selected', background: 'layer' });
		expect(svg).toMatchInlineSnapshot(
			`"<?xml version="1.0" encoding="UTF-8"?><svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><title>textmode.js sketch</title><g id="ascii-cells"><rect width="16" height="16" fill="#080c1c" fill-opacity="0.5019607843137255"/><rect x="8" y="0" width="8" height="16" fill="#c86432" fill-opacity="0.5019607843137255"/><path d="M10.00,12.80L14.00,12.80L14.00,1.60L10.00,1.60Z" fill="#00ff00" fill-opacity="1"/></g></svg>"`
		);
		expect(svg).toContain('<rect width="16" height="16" fill="#080c1c" fill-opacity="0.5019607843137255"/>');
		expect(svg).not.toContain('<rect x="0" y="0"');
		expect(svg).toContain('fill="#c86432" fill-opacity="0.5019607843137255"');
		expect(svg.indexOf('<rect width=')).toBeLessThan(svg.indexOf('<path'));
		const noCells = exporter.$generateSVG(t, {
			target: 'selected',
			background: 'layer',
			includeBackgroundRectangles: false,
		});
		expect(noCells.match(/<rect/g) ?? []).toHaveLength(1);
		expect(exporter.$generateSVG(t, { target: 'selected' })).not.toContain('<rect width="16" height="16"');
		Object.defineProperty(t.layers.base, 'background', {
			value: { r: 9, g: 12, b: 28, a: 128 },
			configurable: true,
		});
		expect(exporter.$generateSVG(t, { target: 'selected', background: 'layer' })).toContain(
			'<rect x="0" y="0" width="8" height="16" fill="#080c1c" fill-opacity="0.5019607843137255"/>'
		);
	});

	it('uses the selected layer background and handles clear or transparent backgrounds', () => {
		const t = createTextmodifierMock();
		Object.defineProperty(t.layers.base, 'background', {
			value: { r: 8, g: 12, b: 28, a: 255 },
			configurable: true,
		});
		Object.defineProperty(t.testLayer, 'background', {
			value: { r: 100, g: 40, b: 20, a: 255 },
			configurable: true,
		});
		const exporter = new SVGExporter();
		expect(exporter.$generateSVG(t, { target: 'selected', background: 'layer', layer: t.testLayer })).toContain(
			'fill="#642814" fill-opacity="1"'
		);
		Object.defineProperty(t.testLayer, 'background', { value: null, configurable: true });
		expect(exporter.$generateSVG(t, { target: 'selected', background: 'layer', layer: t.testLayer })).not.toContain(
			'<rect width="16"'
		);
		Object.defineProperty(t.testLayer, 'background', {
			value: { r: 5, g: 6, b: 7, a: 0 },
			configurable: true,
		});
		expect(exporter.$generateSVG(t, { target: 'selected', background: 'layer', layer: t.testLayer })).not.toContain(
			'<rect width="16"'
		);
	});

	it('supports explicit background colors', () => {
		const t = createTextmodifierMock();
		const exporter = new SVGExporter();
		const background = { r: 10, g: 20, b: 30, a: 255 } as unknown as NonNullable<
			import('./types.js').SVGExportOptions['background']
		>;
		expect(exporter.$generateSVG(t, { target: 'selected', background })).toContain(
			'<rect width="16" height="16" fill="#0a141e" fill-opacity="1"/>'
		);
	});

	it('omits background rectangles when disabled', () => {
		const exporter = new SVGExporter();
		const svg = exporter.$generateSVG(createTextmodifierMock(), {
			target: 'selected',
			includeBackgroundRectangles: false,
		});
		expect(svg).not.toContain('<rect');
	});

	it('switches to stroke mode when configured', () => {
		const exporter = new SVGExporter();
		const t = createTextmodifierMock();
		const framebuffer = t.layers.base.drawFramebuffer!;
		const originalRead = framebuffer.readPixels;
		vi.spyOn(framebuffer, 'readPixels').mockImplementation((attachment) =>
			attachment === 1 ? Uint8Array.from([255, 0, 0, 128, 0, 255, 0, 255]) : originalRead(attachment)
		);
		const svg = exporter.$generateSVG(t, {
			target: 'selected',
			drawMode: 'stroke',
			strokeWidth: 2.5,
		});
		expect(svg).toMatchInlineSnapshot(
			`"<?xml version="1.0" encoding="UTF-8"?><svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><title>textmode.js sketch</title><g id="ascii-cells"><rect x="0" y="0" width="8" height="16" stroke="#000000" stroke-opacity="1" fill="none" stroke-width="2.5"/><path d="M0.00,12.80L8.00,12.80L8.00,1.60L0.00,1.60Z" stroke="#ff0000" stroke-opacity="0.5019607843137255" stroke-width="2.5" fill="none"/><rect x="8" y="0" width="8" height="16" stroke="#0000ff" stroke-opacity="0.5019607843137255" fill="none" stroke-width="2.5"/><path d="M10.00,12.80L14.00,12.80L14.00,1.60L10.00,1.60Z" stroke="#00ff00" stroke-opacity="1" stroke-width="2.5" fill="none"/></g></svg>"`
		);
		expect(svg).toContain('stroke-width="2.5"');
		expect(svg).toContain('fill="none"');
		const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
		expect(Array.from(document.querySelectorAll('path')).map((path) => path.getAttribute('stroke'))).toEqual([
			'#ff0000',
			'#00ff00',
		]);
		expect(document.querySelector('rect[stroke="#0000ff"]')?.getAttribute('stroke-opacity')).toBe(
			String(128 / 255)
		);
		expect(document.querySelector('path')?.getAttribute('stroke-opacity')).toBe(String(128 / 255));
	});

	it('rejects invalid explicit background channels before inserting them into SVG', () => {
		const background = { r: '1" onload="alert(1)', g: 0, b: 0, a: 255 } as unknown as NonNullable<
			import('./types.js').SVGExportOptions['background']
		>;
		expect(() =>
			new SVGExporter().$generateSVG(createTextmodifierMock(), { target: 'selected', background })
		).toThrow(TypeError);
	});

	it('generates SVG from a selected user layer', () => {
		const exporter = new SVGExporter();
		const textmodifier = createTextmodifierMock();
		const svg = exporter.$generateSVG(textmodifier, {
			target: 'selected',
			layer: textmodifier.testLayer,
			includeBackgroundRectangles: false,
		});

		expect(svg).toContain('M2.00,12.80');
		expect(svg).toContain('M8.00,12.80');
	});

	it('triggers a download when saving', async () => {
		const exporter = new SVGExporter();
		const createObjectURL = vi.fn(() => 'blob:svg-export');
		const revokeObjectURL = vi.fn();
		vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

		const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		const appendSpy = vi.spyOn(document.body, 'appendChild');

		exporter.$saveSVG(createTextmodifierMock(), { filename: 'test.svg' });

		expect(clickSpy).toHaveBeenCalledTimes(1);
		expect(createObjectURL).toHaveBeenCalledTimes(1);
		expect(revokeObjectURL).not.toHaveBeenCalled();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(revokeObjectURL).toHaveBeenCalledWith('blob:svg-export');

		const anchor = appendSpy.mock.calls[0]?.[0] as HTMLAnchorElement;
		expect(anchor.download).toBe('test.svg');
	});
});
