import { LayerBlendMode } from 'textmode.js';

/** Stable document names for renderer blend modes. */
export const LAYER_BLEND_MODE_NAMES: Readonly<Record<LayerBlendMode, string>> = {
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

export function getLayerBlendModeName(mode: LayerBlendMode | number): string {
	return LAYER_BLEND_MODE_NAMES[mode as LayerBlendMode] ?? `unknown (${String(mode)})`;
}
