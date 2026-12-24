import { LayerBlendMode, type TextmodeGrid } from 'textmode.js';
import type { ResolvedLayerStackExportTarget } from '../base/index.js';
import { getLayerBlendModeName } from '../base/index.js';
import type { RGBA } from './types.js';

export interface SVGStackLayerContent {
	target: ResolvedLayerStackExportTarget;
	fontSize: number;
	background?: RGBA;
	content: string;
}

function svgNumber(value: number): string {
	return Object.is(value, -0) ? '0' : String(value);
}

function escapeAttribute(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function colorAttributes(color: RGBA): string {
	const hex = [color.r, color.g, color.b].map((channel) => channel.toString(16).padStart(2, '0')).join('');
	return `fill="#${hex}" fill-opacity="${svgNumber(color.a / 255)}"`;
}

export function resolveCSSBlendMode(mode: LayerBlendMode): string | undefined {
	switch (mode) {
		case LayerBlendMode.NORMAL:
			return undefined;
		case LayerBlendMode.ADDITIVE:
			return 'plus-lighter';
		case LayerBlendMode.MULTIPLY:
		case LayerBlendMode.SCREEN:
		case LayerBlendMode.DARKEN:
		case LayerBlendMode.LIGHTEN:
		case LayerBlendMode.OVERLAY:
		case LayerBlendMode.DIFFERENCE:
		case LayerBlendMode.EXCLUSION:
			return getLayerBlendModeName(mode);
		case LayerBlendMode.SOFT_LIGHT:
			return 'soft-light';
		case LayerBlendMode.HARD_LIGHT:
			return 'hard-light';
		case LayerBlendMode.COLOR_DODGE:
			return 'color-dodge';
		case LayerBlendMode.COLOR_BURN:
			return 'color-burn';
		case LayerBlendMode.HSL_HUE:
			return 'hue';
		case LayerBlendMode.HSL_SATURATION:
			return 'saturation';
		case LayerBlendMode.HSL_COLOR:
			return 'color';
		case LayerBlendMode.HSL_LUMINOSITY:
			return 'luminosity';
		default:
			return undefined;
	}
}

function placement(target: ResolvedLayerStackExportTarget, canvasHeight: number): { x: number; y: number } {
	const gridOffsetX = target.grid.offsetX ?? 0;
	const gridOffsetY = target.grid.offsetY ?? 0;
	return {
		x: gridOffsetX + target.offsetX,
		y: canvasHeight - target.grid.height - (gridOffsetY + target.offsetY),
	};
}

function transformAttribute(target: ResolvedLayerStackExportTarget, canvasHeight: number): string {
	const position = placement(target, canvasHeight);
	const transform = [];
	if (position.x !== 0 || position.y !== 0)
		transform.push(`translate(${svgNumber(position.x)} ${svgNumber(position.y)})`);
	if (target.rotationZ !== 0) {
		transform.push(
			`rotate(${svgNumber(-target.rotationZ)} ${svgNumber(target.grid.width / 2)} ${svgNumber(target.grid.height / 2)})`
		);
	}
	return transform.length ? ` transform="${transform.join(' ')}"` : '';
}

function transformedGridPath(target: ResolvedLayerStackExportTarget, canvasHeight: number): string {
	const position = placement(target, canvasHeight);
	const angle = (-target.rotationZ * Math.PI) / 180;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const centerX = target.grid.width / 2;
	const centerY = target.grid.height / 2;
	const corners: Array<[number, number]> = [
		[0, 0],
		[target.grid.width, 0],
		[target.grid.width, target.grid.height],
		[0, target.grid.height],
	];
	const points = corners.map(([x, y]) => {
		const localX = x - centerX;
		const localY = y - centerY;
		return [
			position.x + centerX + cos * localX - sin * localY,
			position.y + centerY + sin * localX + cos * localY,
		] as const;
	});
	return points
		.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${svgNumber(x)} ${svgNumber(y)}`)
		.join(' ')
		.concat(' Z');
}

/** Writes a single canvas-sized SVG with ordered, editable layer groups. */
export class SVGStackComposer {
	public _compose(
		width: number,
		height: number,
		layers: readonly SVGStackLayerContent[],
		backdrop?: RGBA,
		includeOutsideBackgrounds = true
	): string {
		const definitions = [
			`<clipPath id="textmode-canvas-clip" clipPathUnits="userSpaceOnUse"><rect x="0" y="0" width="${svgNumber(width)}" height="${svgNumber(height)}"/></clipPath>`,
			...layers.map(
				({ target }) =>
					`<clipPath id="textmode-${target.id}-clip" clipPathUnits="userSpaceOnUse"><rect x="0" y="0" width="${svgNumber(target.grid.width)}" height="${svgNumber(target.grid.height)}"/></clipPath>`
			),
		].join('');
		const parts = [
			'<?xml version="1.0" encoding="UTF-8"?>',
			`<svg width="${svgNumber(width)}" height="${svgNumber(height)}" viewBox="0 0 ${svgNumber(width)} ${svgNumber(height)}" xmlns="http://www.w3.org/2000/svg">`,
			'<title>textmode.js sketch</title>',
			`<defs>${definitions}</defs>`,
			'<g id="textmode-scene" clip-path="url(#textmode-canvas-clip)" style="isolation:isolate">',
		];
		if (backdrop) {
			parts.push(
				`<rect id="textmode-scene-backdrop" x="0" y="0" width="${svgNumber(width)}" height="${svgNumber(height)}" ${colorAttributes(backdrop)}/>`
			);
		}

		layers.forEach(({ target, fontSize, background, content }, index) => {
			const layerId = `textmode-${target.id}`;
			const sourceMode = getLayerBlendModeName(target.blendMode);
			const cssBlend = index === 0 ? undefined : resolveCSSBlendMode(target.blendMode);
			const style = cssBlend ? ` style="mix-blend-mode:${cssBlend}"` : '';
			const hidden = target.visible ? '' : ' display="none"';
			parts.push(
				`<g id="${layerId}" data-layer-id="${escapeAttribute(target.id)}" data-layer-index="${index}" data-layer-label="${escapeAttribute(target.label)}" data-visible="${target.visible}" data-blend-mode="${sourceMode}" data-offset-x="${svgNumber(target.offsetX)}" data-offset-y="${svgNumber(target.offsetY)}" data-rotation-z="${svgNumber(target.rotationZ)}" data-cols="${svgNumber(target.grid.cols)}" data-rows="${svgNumber(target.grid.rows)}" data-cell-width="${svgNumber(target.grid.cellWidth)}" data-cell-height="${svgNumber(target.grid.cellHeight)}" data-font-size="${svgNumber(fontSize)}" opacity="${svgNumber(target.opacity)}"${style}${hidden}>`
			);
			if (includeOutsideBackgrounds && background && index > 0) {
				const gridPath = transformedGridPath(target, height);
				parts.push(
					`<path d="M0 0 H${svgNumber(width)} V${svgNumber(height)} H0 Z ${gridPath}" fill-rule="evenodd" ${colorAttributes(background)}/>`
				);
			}
			const placementTransform = transformAttribute(target, height);
			parts.push(
				`<g${placementTransform}><g clip-path="url(#textmode-${target.id}-clip)">${content}</g></g></g>`
			);
		});

		parts.push('</g></svg>');
		return parts.join('');
	}
}

export function isValidSVGGrid(grid: TextmodeGrid): boolean {
	return [grid.width, grid.height, grid.cols, grid.rows, grid.cellWidth, grid.cellHeight].every(
		(value) => Number.isFinite(value) && value > 0
	);
}
