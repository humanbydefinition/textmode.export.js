import { LayerBlendMode, type Textmodifier, type TextmodeFramebuffer, type TextmodeGrid } from 'textmode.js';
import type { TextmodeFont, TextmodeTileset } from 'textmode.js';
import type { TextmodeLayer } from 'textmode.js';

/**
 * Shared option for exporters that read layer framebuffer data.
 *
 * @category Layer data export
 *
 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/LayerExportOptions | LayerExportOptions API reference}
 */
export interface LayerExportOptions {
	/**
	 * Layer to export.
	 *
	 * Defaults to `textmodifier.layers.base`.
	 *
	 * @see {@link https://code.textmode.art/api/textmode.export.js/interfaces/LayerExportOptions#layer | LayerExportOptions.layer API reference}
	 */
	layer?: TextmodeLayer;
}

export interface ResolvedLayerExportTarget {
	id: string;
	label: string;
	layer: TextmodeLayer;
	grid: TextmodeGrid;
	font: TextmodeFont | TextmodeTileset;
	useTileColors: boolean;
	drawFramebuffer: TextmodeFramebuffer;
}

export interface ResolvedLayerStackExportTarget extends ResolvedLayerExportTarget {
	visible: boolean;
	opacity: number;
	blendMode: LayerBlendMode;
	offsetX: number;
	offsetY: number;
	rotationZ: number;
}

export interface LayerTargetOption {
	id: string;
	label: string;
	layer: TextmodeLayer;
}

export interface LayerTargetProvider {
	getOptions(): LayerTargetOption[];
	getLayerById(id: string): TextmodeLayer | undefined;
	getDefaultId(): string;
}

function getLayerLabel(id: string, layer: TextmodeLayer): string {
	const baseLabel = id === 'base' ? 'Base layer' : `Layer ${Number.parseInt(id.replace('layer-', ''), 10)}`;
	return layer.isVisible() ? baseLabel : `${baseLabel} (hidden)`;
}

export function getLayerTargetOptions(textmodifier: Textmodifier): LayerTargetOption[] {
	const layers = [
		{ id: 'base', layer: textmodifier.layers.base },
		...textmodifier.layers.all.map((layer, index) => ({ id: `layer-${index + 1}`, layer })),
	];

	return layers.map(({ id, layer }) => ({
		id,
		label: getLayerLabel(id, layer),
		layer,
	}));
}

export function createLayerTargetProvider(textmodifier: Textmodifier): LayerTargetProvider {
	return {
		getOptions: () => getLayerTargetOptions(textmodifier),
		getLayerById: (id) => getLayerTargetOptions(textmodifier).find((option) => option.id === id)?.layer,
		getDefaultId: () => 'base',
	};
}

export function getLayerTargetId(textmodifier: Textmodifier, layer: TextmodeLayer): string {
	if (layer === textmodifier.layers.base) {
		return 'base';
	}

	const index = textmodifier.layers.all.indexOf(layer);
	if (index >= 0) {
		return `layer-${index + 1}`;
	}

	throw new Error('[textmode-export] Cannot export a layer that is not managed by this Textmodifier instance.');
}

export function resolveLayerExportTarget(textmodifier: Textmodifier, layer?: TextmodeLayer): ResolvedLayerExportTarget {
	const targetLayer = layer ?? textmodifier.layers.base;
	const id = getLayerTargetId(textmodifier, targetLayer);
	const grid = targetLayer.grid;
	const font = targetLayer.font;
	const drawFramebuffer = targetLayer.drawFramebuffer;

	if (!grid || !drawFramebuffer) {
		throw new Error('[textmode-export] Cannot export an uninitialized layer.');
	}

	const useTileColors =
		typeof (targetLayer as { useTileColors?: () => boolean }).useTileColors === 'function'
			? Boolean((targetLayer as { useTileColors: () => boolean }).useTileColors())
			: false;

	return {
		id,
		label: getLayerLabel(id, targetLayer),
		layer: targetLayer,
		grid,
		font,
		useTileColors,
		drawFramebuffer,
	};
}

export function resolveLayerStackExportTargets(
	textmodifier: Textmodifier,
	selectedLayers?: readonly TextmodeLayer[]
): ResolvedLayerStackExportTarget[] {
	const layers = selectedLayers ?? [textmodifier.layers.base, ...textmodifier.layers.all];

	return layers.map((layer) => {
		const target = resolveLayerExportTarget(textmodifier, layer);
		const offset = layer.offset();
		return {
			...target,
			visible: layer.isVisible(),
			opacity: layer.opacity() ?? 1,
			blendMode: layer.blendMode() ?? LayerBlendMode.NORMAL,
			offsetX: offset?.x ?? 0,
			offsetY: offset?.y ?? 0,
			rotationZ: layer.rotateZ() ?? 0,
		};
	});
}
