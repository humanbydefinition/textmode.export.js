import type { TextmodeLayer } from 'textmode.js';
import type { LayerTargetOption, LayerTargetProvider } from '../../../exporters/base/index.js';
import { Field } from '../base/Field.js';
import { Component } from '../base/Component.js';
import { SelectInput } from './SelectInput.js';

export interface LayerTargetSelectProps {
	id: string;
	provider: LayerTargetProvider;
}

export class LayerTargetSelect extends Component<void> {
	private readonly provider: LayerTargetProvider;
	private readonly field: Field;
	private readonly select: SelectInput<string>;
	private selectedLayer?: TextmodeLayer;
	private displayedOptions: LayerTargetOption[] = [];
	private readonly handleLayerChange = () => {
		this.selectedLayer = this.displayedOptions.find((option) => option.id === this.select.value)?.layer;
		this.refresh();
	};

	constructor(props: LayerTargetSelectProps) {
		super();
		this.provider = props.provider;
		this.field = new Field({
			label: 'layer',
			labelFor: props.id,
			variant: 'full',
		});
		this.select = new SelectInput<string>({
			id: props.id,
			options: [],
			defaultValue: props.provider.getDefaultId(),
		});
	}

	render(): HTMLElement {
		const container = document.createElement('div');
		this.field.mount(container);
		this.refresh();
		this.select.mount(this.field.root);
		return container;
	}

	get layer(): TextmodeLayer | undefined {
		this.refresh();
		return this.selectedLayer;
	}

	get selectElement(): HTMLSelectElement {
		return this.select.selectElement;
	}

	get fieldElement(): HTMLElement {
		return this.field.root;
	}

	setDisabled(disabled: boolean): void {
		this.select.selectElement.disabled = disabled;
	}

	refresh(): void {
		const options = this.provider.getOptions();
		const retained = options.find((option) => option.layer === this.selectedLayer);
		const nextOption =
			retained ?? options.find((option) => option.id === this.provider.getDefaultId()) ?? options[0];
		const nextValue = nextOption?.id ?? '';
		const optionsChanged =
			options.length !== this.displayedOptions.length ||
			options.some(({ id, label, layer }, index) => {
				const displayed = this.displayedOptions[index];
				return id !== displayed?.id || label !== displayed.label || layer !== displayed.layer;
			});
		if (optionsChanged) {
			this.displayedOptions = options;
			this.select.update({
				options: options.map(({ id, label }) => ({ value: id, label })),
				defaultValue: nextValue,
			});
		}
		if (!this.select.isMounted() || this.select.value !== nextValue) {
			this.select.value = nextValue;
		}
		this.selectedLayer = nextOption?.layer;
	}

	protected override onMount(): void {
		this.select.selectElement.addEventListener('change', this.handleLayerChange);
	}

	protected override _onUnmount(): void {
		this.select.selectElement.removeEventListener('change', this.handleLayerChange);
		this.select.unmount();
		this.field.unmount();
	}

	protected override _onDestroy(): void {
		this.select.destroy();
		this.field.destroy();
	}
}
