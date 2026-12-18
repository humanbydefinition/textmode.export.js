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

		this.layerTarget?.mount(container);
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

		return container;
	}

	getOptions(): SVGExportOptions {
		return {
			layer: this.layerTarget?.layer,
			includeBackgroundRectangles: this.includeBackground.checked,
			drawMode: this.drawMode.value,
			strokeWidth: Number.parseFloat(this.strokeWidth.value),
		};
	}

	setDefaults(values: Partial<SVGExportOptions>): void {
		Object.assign(this._config.defaultOptions, values);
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
		this.includeBackground.checked = defaults.includeBackgroundRectangles ?? true;
		this.drawMode.value = defaults.drawMode ?? 'fill';
		this.strokeWidth.value = String(defaults.strokeWidth ?? 1);
		this.strokeWidth.refresh();
	}
}
