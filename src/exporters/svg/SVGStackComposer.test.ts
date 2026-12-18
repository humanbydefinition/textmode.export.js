// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { LayerBlendMode, type TextmodeGrid } from 'textmode.js';
import type { ResolvedLayerStackExportTarget } from '../base/index.js';
import { SVGStackComposer, resolveCSSBlendMode } from './SVGStackComposer.js';

describe('SVGStackComposer', () => {
	it.each([
		[LayerBlendMode.NORMAL, undefined],
		[LayerBlendMode.ADDITIVE, 'plus-lighter'],
		[LayerBlendMode.MULTIPLY, 'multiply'],
		[LayerBlendMode.SCREEN, 'screen'],
		[LayerBlendMode.SUBTRACT, undefined],
		[LayerBlendMode.DARKEN, 'darken'],
		[LayerBlendMode.LIGHTEN, 'lighten'],
		[LayerBlendMode.OVERLAY, 'overlay'],
		[LayerBlendMode.SOFT_LIGHT, 'soft-light'],
		[LayerBlendMode.HARD_LIGHT, 'hard-light'],
		[LayerBlendMode.COLOR_DODGE, 'color-dodge'],
		[LayerBlendMode.COLOR_BURN, 'color-burn'],
		[LayerBlendMode.DIFFERENCE, 'difference'],
		[LayerBlendMode.EXCLUSION, 'exclusion'],
		[LayerBlendMode.HSL_HUE, 'hue'],
		[LayerBlendMode.HSL_SATURATION, 'saturation'],
		[LayerBlendMode.HSL_COLOR, 'color'],
		[LayerBlendMode.HSL_LUMINOSITY, 'luminosity'],
		[LayerBlendMode.DIVIDE, undefined],
	] as const)('maps renderer blend mode %s to CSS mode %s', (mode, cssMode) => {
		expect(resolveCSSBlendMode(mode)).toBe(cssMode);
	});

	it('escapes metadata and emits one isolated, clipped scene without collapsing stack whitespace', () => {
		const target = {
			id: 'layer-1',
			label: 'A & <"layer">',
			layer: {} as never,
			grid: {
				cols: 1,
				rows: 1,
				cellWidth: 8,
				cellHeight: 16,
				width: 8,
				height: 16,
				offsetX: 0,
				offsetY: 0,
			} as TextmodeGrid,
			font: {} as never,
			useTileColors: false,
			drawFramebuffer: {} as never,
			visible: true,
			opacity: 0.5,
			blendMode: LayerBlendMode.ADDITIVE,
			offsetX: 1.25,
			offsetY: -2,
			rotationZ: 30,
		} satisfies ResolvedLayerStackExportTarget;
		const base = { ...target, id: 'base', label: 'Base layer', blendMode: LayerBlendMode.NORMAL };
		const svg = new SVGStackComposer().$compose(32, 24, [
			{ target: base, fontSize: 16, content: '' },
			{
				target,
				fontSize: 16,
				content: '<g data-whitespace="two  spaces"></g>',
			},
		]);
		const document = new DOMParser().parseFromString(svg, 'image/svg+xml');

		expect(document.querySelector('parsererror')).toBeNull();
		expect(document.querySelectorAll('svg')).toHaveLength(1);
		expect(document.querySelectorAll('title')).toHaveLength(1);
		expect(document.querySelector('#textmode-scene')?.getAttribute('style')).toBe('isolation:isolate');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('data-layer-label')).toBe('A & <"layer">');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('style')).toBe('mix-blend-mode:plus-lighter');
		expect(document.querySelector('#textmode-layer-1')?.getAttribute('data-font-size')).toBe('16');
		expect(svg).not.toContain('data-glyph-source');
		expect(svg).toContain('data-whitespace="two  spaces"');
		expect(svg).toContain('translate(1.25 10) rotate(-30 4 8)');
		expect(svg).toContain('id="textmode-layer-1-clip"');
	});
});
