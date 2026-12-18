import type { TXTExportOptions } from '../../exporters/txt/index.js';
import { overlayClasses } from '../utils/classes.js';
import { CheckboxInput } from '../components/inputs/CheckboxInput.js';
import { TextInput } from '../components/inputs/TextInput.js';
import { Field } from '../components/base/Field.js';
import { LayerTargetSelect } from '../components/inputs/LayerTargetSelect.js';
import type { BladeConfig } from './Blade.js';
import { Blade } from './Blade.js';

export class TextBlade extends Blade<TXTExportOptions> {
	private readonly layerTarget?: LayerTargetSelect;

	private trailingSpaces = this._manageComponent(
		new CheckboxInput({
			label: 'preserve trailing spaces',
			defaultChecked: false,
		})
	);

	private emptyCharacter = this._manageComponent(
		new TextInput({
			id: 'textmode-export-empty-character',
			defaultValue: ' ',
			maxLength: 1,
		})
	);

	constructor(config: BladeConfig<TXTExportOptions>) {
		super(config);
		if (config.layerTargetProvider) {
			this.layerTarget = this._manageComponent(
				new LayerTargetSelect({
					id: 'textmode-export-txt-layer',
					provider: config.layerTargetProvider,
				})
			);
		}
	}

	render(): HTMLElement {
		const container = document.createElement('div');
		container.classList.add(overlayClasses.stack);

		this.layerTarget?.mount(container);
		this.trailingSpaces.mount(container);

		const emptyField = new Field({
			label: 'empty character',
			labelFor: 'textmode-export-empty-character',
			variant: 'full',
		});
		emptyField.mount(container);
		this.emptyCharacter.mount(emptyField.root);

		return container;
	}

	getOptions(): TXTExportOptions {
		const defaults = this._config.defaultOptions;
		const value = this.emptyCharacter.value || defaults.emptyCharacter;
		return {
			layer: this.layerTarget?.layer,
			preserveTrailingSpaces: this.trailingSpaces.checked,
			emptyCharacter: value,
		};
	}

	setDefaults(values: Partial<TXTExportOptions>): void {
		Object.assign(this._config.defaultOptions, values);
		this.reset();
	}

	reset(): void {
		this.applyDefaults();
	}

	validate(): boolean {
		const value = this.emptyCharacter.value;
		return value.length <= 1;
	}

	refreshLayerTargets(): void {
		this.layerTarget?.refresh();
	}

	private applyDefaults(): void {
		const defaults = this._config.defaultOptions;
		this.trailingSpaces.checked = defaults.preserveTrailingSpaces ?? false;
		this.emptyCharacter.value = defaults.emptyCharacter ?? ' ';
	}
}
