import type { Textmodifier } from 'textmode.js';
import { resolveLayerExportTarget, type LayerExportOptions } from '../base/index.js';
import { IMAGE_MIME_TYPES, ImageExporter, type ImageExportOptions } from '../image/index.js';
import { SVGExporter, type SVGExportOptions } from '../svg/index.js';
import { TXTExporter, type TXTExportOptions } from '../txt/index.js';
import type { ZIPFrameFormat, ZIPFrameSerializer } from './types.js';
import { ZIPExportError } from './errors.js';

const textEncoder = new TextEncoder();

function sanitizedOptions(options: unknown): Record<string, unknown> {
	if (!options || typeof options !== 'object' || Array.isArray(options)) return {};
	const clean = { ...(options as Record<string, unknown>) };
	delete clean.filename;
	delete clean.format;
	return clean;
}

function rasterSerializer(format: 'png' | 'jpg' | 'webp'): ZIPFrameSerializer {
	const exporter = new ImageExporter();
	return {
		extension: `.${format}`,
		compression: 'store',
		getDimensions({ canvas, frameOptions }) {
			const clean = sanitizedOptions(frameOptions) as ImageExportOptions;
			const scale = Math.abs(clean.scale ?? 1);
			return {
				width: Math.round(canvas.width * scale),
				height: Math.round(canvas.height * scale),
			};
		},
		async serialize({ canvas, frameOptions }) {
			const blob = await exporter.$toImageBlob(canvas, {
				...sanitizedOptions(frameOptions),
				format,
			} as ImageExportOptions);
			const expectedType = IMAGE_MIME_TYPES[format];
			if (blob.type.toLowerCase() !== expectedType) {
				throw new ZIPExportError(
					'ZIP_EXPORT_ENCODING_UNSUPPORTED',
					`The browser returned '${blob.type || 'an unknown format'}' instead of '${expectedType}'.`
				);
			}
			return new Uint8Array(await blob.arrayBuffer());
		},
	};
}

function svgSerializer(textmodifier: Textmodifier): ZIPFrameSerializer {
	const exporter = new SVGExporter();
	return {
		extension: '.svg',
		compression: 'deflate',
		getDimensions({ frameOptions }) {
			const clean = sanitizedOptions(frameOptions) as SVGExportOptions;
			return exporter.$getDimensions(textmodifier, clean);
		},
		async serialize({ frameOptions }) {
			const clean = sanitizedOptions(frameOptions) as SVGExportOptions;
			return textEncoder.encode(exporter.$generateSVG(textmodifier, clean));
		},
	};
}

function textSerializer(textmodifier: Textmodifier): ZIPFrameSerializer {
	return {
		extension: '.txt',
		compression: 'deflate',
		getDimensions({ frameOptions }) {
			const clean = sanitizedOptions(frameOptions);
			const target = resolveLayerExportTarget(textmodifier, clean.layer as LayerExportOptions['layer']);
			return { width: target.grid.width, height: target.grid.height };
		},
		async serialize({ frameOptions }) {
			const clean = sanitizedOptions(frameOptions);
			const output = new TXTExporter().$generateTXT(textmodifier, clean as TXTExportOptions);
			return textEncoder.encode(output);
		},
	};
}

/** Resolves the thin adapter for one supported ZIP frame format. */
export function createZIPFrameSerializerRegistry(
	textmodifier: Textmodifier
): Record<ZIPFrameFormat, ZIPFrameSerializer> {
	return {
		png: rasterSerializer('png'),
		jpg: rasterSerializer('jpg'),
		webp: rasterSerializer('webp'),
		svg: svgSerializer(textmodifier),
		txt: textSerializer(textmodifier),
	} satisfies Record<ZIPFrameFormat, ZIPFrameSerializer>;
}
