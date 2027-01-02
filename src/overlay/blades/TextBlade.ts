import type { TXTExportOptions } from '../../exporters/txt';
import { overlayClasses } from '../utils/classes';
import { CheckboxInput } from '../components/inputs/CheckboxInput';
import { TextInput } from '../components/inputs/TextInput';
import { Field } from '../components/base/Field';
import { LayerTargetSelect } from '../components/inputs/LayerTargetSelect';
import { Blade, type BladeConfig } from './Blade';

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

	public render(): HTMLElement {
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

	public getOptions(): TXTExportOptions {
		const defaults = this._config.defaultOptions;
		const value = this.emptyCharacter.value || defaults.emptyCharacter;
		return {
			layer: this.layerTarget?.layer,
			preserveTrailingSpaces: this.trailingSpaces.checked,
			emptyCharacter: value,
		};
	}

	public setDefaults(values: Partial<TXTExportOptions>): void {
		Object.assign(this._config.defaultOptions, values);
		this.reset();
	}

	public reset(): void {
		this.applyDefaults();
	}

	public validate(): boolean {
		const value = this.emptyCharacter.value;
		return value.length <= 1;
	}

	public refreshLayerTargets(): void {
		this.layerTarget?.refresh();
	}

	private applyDefaults(): void {
		const defaults = this._config.defaultOptions;
		this.trailingSpaces.checked = defaults.preserveTrailingSpaces ?? false;
		this.emptyCharacter.value = defaults.emptyCharacter ?? ' ';
	}
}
