import type { ExportDefaults, ExportDefaultsPatch, ExportFormat } from '../types';
import { createExportDefaults } from './ExportDefaults';

export type ExportDefaultsResetTarget = ExportFormat | 'format';

function replaceObject<TValue extends object>(target: TValue, source: TValue): void {
	for (const key of Object.keys(target) as Array<keyof TValue>) {
		delete target[key];
	}
	Object.assign(target, source);
}

function cloneDefaults(defaults: ExportDefaults): ExportDefaults {
	return {
		format: defaults.format,
		txt: { ...defaults.txt },
		json: { ...defaults.json },
		image: { ...defaults.image },
		svg: { ...defaults.svg },
		gif: { ...defaults.gif },
		video: { ...defaults.video },
	};
}

export class DefaultsStore {
	private _defaults: ExportDefaults;

	constructor() {
		this._defaults = createExportDefaults();
	}

	public snapshot(): ExportDefaults {
		return cloneDefaults(this._defaults);
	}

	public get<TFormat extends ExportFormat>(format: TFormat): ExportDefaults[TFormat] {
		return this._defaults[format];
	}

	public merge(patch: ExportDefaultsPatch): void {
		const { target: svgTarget, ...svgOptions } = patch.svg ?? {};
		if (svgTarget !== undefined && svgTarget !== 'selected' && svgTarget !== 'all') {
			throw new TypeError("[textmode-export] SVG target must be 'selected' or 'all'.");
		}
		if (patch.format) this._defaults.format = patch.format;
		if (patch.txt) Object.assign(this._defaults.txt, patch.txt);
		if (patch.json) Object.assign(this._defaults.json, patch.json);
		if (patch.image) Object.assign(this._defaults.image, patch.image);
		if (patch.svg) Object.assign(this._defaults.svg, svgOptions);
		if (svgTarget !== undefined) this._defaults.svg.target = svgTarget;
		if (patch.gif) Object.assign(this._defaults.gif, patch.gif);
		if (patch.video) Object.assign(this._defaults.video, patch.video);
	}

	public reset(target?: ExportDefaultsResetTarget): void {
		const curated = createExportDefaults();
		if (!target) {
			this._defaults.format = curated.format;
			replaceObject(this._defaults.txt, curated.txt);
			replaceObject(this._defaults.json, curated.json);
			replaceObject(this._defaults.image, curated.image);
			replaceObject(this._defaults.svg, curated.svg);
			replaceObject(this._defaults.gif, curated.gif);
			replaceObject(this._defaults.video, curated.video);
			return;
		}
		switch (target) {
			case 'format':
				this._defaults.format = curated.format;
				break;
			case 'txt':
				replaceObject(this._defaults.txt, curated.txt);
				break;
			case 'json':
				replaceObject(this._defaults.json, curated.json);
				break;
			case 'image':
				replaceObject(this._defaults.image, curated.image);
				break;
			case 'svg':
				replaceObject(this._defaults.svg, curated.svg);
				break;
			case 'gif':
				replaceObject(this._defaults.gif, curated.gif);
				break;
			case 'video':
				replaceObject(this._defaults.video, curated.video);
				break;
		}
	}

	public get current(): Readonly<ExportDefaults> {
		return this.snapshot();
	}
}
