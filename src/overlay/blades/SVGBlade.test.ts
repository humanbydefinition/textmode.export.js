// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import type { TextmodeLayer } from 'textmode.js';
import { SVGBlade } from './SVGBlade.js';
import type { LayerTargetProvider } from '../../exporters/base/index.js';
import { createExportDefaults } from '../config/ExportDefaults.js';

function layer(): TextmodeLayer {
	return {} as TextmodeLayer;
}

function provider() {
	const base = layer();
	const first = layer();
	const second = layer();
	let options = [
		{ id: 'base', label: 'Base layer', layer: base },
		{ id: 'layer-1', label: 'Layer 1', layer: first },
		{ id: 'layer-2', label: 'Layer 2', layer: second },
	];
	const targetProvider: LayerTargetProvider = {
		getDefaultId: () => 'base',
		getOptions: () => options,
		getLayerById: (id) => options.find((option) => option.id === id)?.layer,
	};
	return { targetProvider, base, first, second, setOptions: (next: typeof options) => (options = next) };
}

describe('SVGBlade', () => {
	it('defaults to all layers and only sends a layer in selected mode', () => {
		const layers = provider();
		const blade = new SVGBlade({
			format: 'svg',
			label: 'vector (.svg)',
			supportsClipboard: true,
			defaultOptions: createExportDefaults().svg,
			layerTargetProvider: layers.targetProvider,
		});
		const container = document.createElement('div');
		blade.mount(container);

		const target = container.querySelector<HTMLSelectElement>('#textmode-export-svg-target')!;
		const layerSelect = container.querySelector<HTMLSelectElement>('#textmode-export-svg-layer')!;
		expect(blade.getOptions()).toMatchObject({ target: 'all', layer: undefined });
		expect(layerSelect.disabled).toBe(true);
		expect(layerSelect.closest('[hidden]')).not.toBeNull();

		target.value = 'selected';
		target.dispatchEvent(new Event('change'));
		expect(blade.getOptions()).toMatchObject({ target: 'selected', layer: layers.base });
		expect(layerSelect.disabled).toBe(false);
		layerSelect.value = 'layer-1';
		layerSelect.dispatchEvent(new Event('change'));
		expect(blade.getOptions().layer).toBe(layers.first);

		layers.setOptions([
			{ id: 'base', label: 'Base layer', layer: layers.base },
			{ id: 'layer-1', label: 'Layer 1', layer: layers.second },
			{ id: 'layer-2', label: 'Layer 2', layer: layers.first },
		]);
		expect(blade.getOptions().layer).toBe(layers.first);
		expect(layerSelect.value).toBe('layer-2');
		blade.refreshLayerTargets();
		expect(blade.getOptions().layer).toBe(layers.first);

		layers.setOptions([{ id: 'base', label: 'Base layer', layer: layers.base }]);
		blade.refreshLayerTargets();
		expect(layerSelect.value).toBe('base');
		expect(blade.getOptions().layer).toBe(layers.base);
		blade.destroy();
	});

	it('restores focus when reset defaults hide the layer selector and restores all on reset', () => {
		const layers = provider();
		const defaults = createExportDefaults().svg;
		const blade = new SVGBlade({
			format: 'svg',
			label: 'vector (.svg)',
			supportsClipboard: true,
			defaultOptions: defaults,
			layerTargetProvider: layers.targetProvider,
		});
		const host = document.createElement('div');
		document.body.appendChild(host);
		const shadow = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadow.appendChild(container);
		blade.mount(container);
		blade.setDefaults({ target: 'selected' });
		const target = container.querySelector<HTMLSelectElement>('#textmode-export-svg-target')!;
		const layerSelect = container.querySelector<HTMLSelectElement>('#textmode-export-svg-layer')!;
		layerSelect.focus();

		blade.setDefaults({ target: 'all' });
		expect(shadow.activeElement).toBe(target);
		expect(layerSelect.disabled).toBe(true);
		blade.reset();
		expect(blade.getOptions().target).toBe('all');
		blade.destroy();
	});

	it('keeps the stroke width control independent from layer selection', () => {
		const blade = new SVGBlade({
			format: 'svg',
			label: 'vector (.svg)',
			supportsClipboard: true,
			defaultOptions: createExportDefaults().svg,
		});
		const container = document.createElement('div');
		blade.mount(container);
		const drawMode = container.querySelector<HTMLSelectElement>('#textmode-export-svg-draw-mode')!;
		const strokeWidth = container.querySelector<HTMLInputElement>('#textmode-export-svg-stroke-width')!;
		expect(strokeWidth.disabled).toBe(true);
		drawMode.value = 'stroke';
		drawMode.dispatchEvent(new Event('change'));
		expect(strokeWidth.disabled).toBe(false);
		strokeWidth.value = '0';
		expect(blade.validate()).toBe(true);
		blade.destroy();
	});
});
