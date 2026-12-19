import type { SVGExportOptions } from '../../exporters/svg/index.js';
import { overlayClasses } from '../utils/classes.js';
import { CheckboxInput } from '../components/inputs/CheckboxInput.js';
import { SelectInput } from '../components/inputs/SelectInput.js';
import { NumberInput } from '../components/inputs/NumberInput.js';
import { Field } from '../components/base/Field.js';
import { Container } from '../components/base/Container.js';
import { LayerTargetSelect } from '../components/inputs/LayerTargetSelect.js';
import type { BladeConfig } from './Blade.js';
import { Blade } from './Blade.js';

export class SVGBlade extends Blade<SVGExportOptions> {
	private readonly layerTarget?: LayerTargetSelect;
	private layerTargetContainer?: HTMLElement;

	private target = this._manageComponent(
		new SelectInput<NonNullable<SVGExportOptions['target']>>({
			id: 'textmode-export-svg-target',
			options: [
				{ value: 'all', label: 'all layers' },
				{ value: 'selected', label: 'selected layer' },
			],
			defaultValue: 'all',
		})
	);

	private includeBackground = this._manageComponent(
		new CheckboxInput({
			id: 'textmode-export-svg-include-backgrounds',
			label: 'include cell backgrounds',
			defaultChecked: true,
		})
	);

	private drawMode = this._manageComponent(
		new SelectInput<NonNullable<SVGExportOptions['drawMode']>>({
			id: 'textmode-export-svg-draw-mode',
			options: [
				{ value: 'fill', label: 'fill' },
				{ value: 'stroke', label: 'stroke' },
			],
			defaultValue: 'fill',
		})
	);

	private strokeWidth = this._manageComponent(
		new NumberInput({
			defaultValue: '1',
			attributes: { min: '0', step: '0.1' },
		})
	);

	constructor(config: BladeConfig<SVGExportOptions>) {
		super(config);
		if (config.layerTargetProvider) {
			this.layerTarget = this._manageComponent(
				new LayerTargetSelect({
					id: 'textmode-export-svg-layer',
					provider: config.layerTargetProvider,
				})
			);
		}
	}

	render(): HTMLElement {
		const container = document.createElement('div');
		container.classList.add(overlayClasses.stack);

		const targetField = new Field({
			label: 'layers',
			labelFor: 'textmode-export-svg-target',
			variant: 'full',
		});
		targetField.mount(container);
		this.target.mount(targetField.root);
		this.target.selectElement.addEventListener('change', () => this.updateLayerTargetVisibility());

		if (this.layerTarget) {
			this.layerTargetContainer = document.createElement('div');
			this.layerTarget.mount(this.layerTargetContainer);
			container.appendChild(this.layerTargetContainer);
		}
		this.includeBackground.mount(container);

		const row = new Container('row');
		row.mount(container);

		const drawModeField = new Field({
			label: 'draw mode',
			labelFor: 'textmode-export-svg-draw-mode',
			variant: 'compact',
		});
		drawModeField.mount(row.root);
		this.drawMode.mount(drawModeField.root);

		const strokeWidthField = new Field({
			label: 'stroke width',
			labelFor: 'textmode-export-svg-stroke-width',
			variant: 'compact',
		});
		strokeWidthField.mount(row.root);
		this.strokeWidth.mount(strokeWidthField.root);
		this.strokeWidth.inputElement.id = 'textmode-export-svg-stroke-width';

		this.drawMode.selectElement.addEventListener('change', () => this.updateStrokeControls());
		this.updateStrokeControls();
		this.updateLayerTargetVisibility();

		return container;
	}

	getOptions(): SVGExportOptions {
		return {
			target: this.target.value,
			layer: this.target.value === 'selected' ? this.layerTarget?.layer : undefined,
			includeBackgroundRectangles: this.includeBackground.checked,
			drawMode: this.drawMode.value,
			strokeWidth: Number.parseFloat(this.strokeWidth.value),
		};
	}

	setDefaults(values: Partial<SVGExportOptions>): void {
		const { target, ...options } = values;
		if (target !== undefined && target !== 'selected' && target !== 'all') {
			throw new TypeError("[textmode-export] SVG target must be 'selected' or 'all'.");
		}
		Object.assign(this._config.defaultOptions, options);
		if (target !== undefined) this._config.defaultOptions.target = target;
		this.reset();
	}

	reset(): void {
		this.applyDefaults();
		this.updateStrokeControls();
	}

	validate(): boolean {
		const value = Number.parseFloat(this.strokeWidth.value);
		if (this.drawMode.value === 'stroke') {
			return Number.isFinite(value) && value >= 0;
		}
		return true;
	}

	refreshLayerTargets(): void {
		this.layerTarget?.refresh();
	}

	private updateStrokeControls(): void {
		const isStroke = this.drawMode.value === 'stroke';
		this.strokeWidth.inputElement.disabled = !isStroke;
		this.strokeWidth.refresh();
	}

	private applyDefaults(): void {
		const defaults = this._config.defaultOptions;
		this.target.value = defaults.target ?? 'all';
		this.includeBackground.checked = defaults.includeBackgroundRectangles ?? true;
		this.drawMode.value = defaults.drawMode ?? 'fill';
		this.strokeWidth.value = String(defaults.strokeWidth ?? 1);
		this.strokeWidth.refresh();
		this.updateLayerTargetVisibility();
	}

	private updateLayerTargetVisibility(): void {
		const selected = this.target.value === 'selected';
		const root = this.layerTargetContainer?.getRootNode();
		const activeElement = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
		if (!selected && this.layerTargetContainer?.contains(activeElement)) {
			this.target.selectElement.focus();
		}
		if (this.layerTargetContainer) {
			this.layerTargetContainer.hidden = !selected;
		}
		this.layerTarget?.setDisabled(!selected);
	}
}
