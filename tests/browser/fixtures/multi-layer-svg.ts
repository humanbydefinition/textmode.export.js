import { LayerBlendMode, textmode } from 'textmode.js';
import type { TextmodeLayer, Textmodifier } from 'textmode.js';
import { ExportPlugin } from '../../../src/index.js';
import type { SVGExportOptions, SVGExportTarget } from '../../../src/exporters/svg/types.js';

interface CaptureResult {
	width: number;
	height: number;
	svg: string;
	frameCountBefore: number;
	frameCountAfter: number;
	canvasPixels: number[];
	svgPixels: number[];
	selectedLayerPixels?: number[];
	selectedLayerWidth?: number;
	selectedLayerHeight?: number;
	targetLayerPixels: number[];
	targetLayerWidth: number;
	targetLayerHeight: number;
	contrastCorner: number[];
	visibilityBefore: boolean;
	visibilityAfter: boolean;
}

interface BrowserFixtureAPI {
	ready: boolean;
	t: Textmodifier;
	userLayer: TextmodeLayer;
	capture(options?: Pick<SVGExportOptions, 'target' | 'background'>): Promise<CaptureResult>;
	captureDensity(target?: SVGExportTarget): Promise<CaptureResult>;
	captureAdditive(alpha: number): Promise<CaptureResult>;
	captureBaseState(visible: boolean, opacity: number, userBackground: boolean): Promise<CaptureResult>;
	setBlendMode(name: keyof typeof LayerBlendMode): Promise<void>;
	setUserVisibility(visible: boolean): Promise<void>;
	setUserOpacity(opacity: number): Promise<void>;
	showOverlay(): void;
	showTilesetOverlay(): Promise<void>;
	restoreTilesetFont(): Promise<void>;
	setUserOffsetAndRotation(): Promise<void>;
	exportTileset(target: SVGExportTarget): Promise<{ success: boolean; message?: string }>;
	zipTileset(target: SVGExportTarget): Promise<{ success: boolean; message?: string; code?: string }>;
	zipCapture(
		target?: SVGExportTarget
	): Promise<{ success: boolean; message?: string; code?: string; bytes?: number[] }>;
}

declare global {
	interface Window {
		multiLayerSVG: BrowserFixtureAPI;
	}
}

const fontURL = '/tests/browser/assets/Bescii-Mono.ttf';
let zipFrameMarker = 0;
const t = textmode.create({
	width: 41,
	height: 67,
	pixelDensity: 1,
	fontSize: 8,
	loadingScreen: { transition: 'none' },
	plugins: [ExportPlugin],
});
const userLayer = t.layers.add({ fontSize: 8 });
userLayer.opacity(0.75);
userLayer.blendMode(LayerBlendMode.SCREEN);

t.draw(() => {
	t.background(18, 30, 48);
	t.printAlign('center', 'middle');
	t.cellColor(190, 38, 28);
	t.rect(4, 2);
	t.charColor(zipFrameMarker === 0 ? 255 : 70, 242, 220);
	t.print(zipFrameMarker === 0 ? 'A' : 'B', -2, 1);
	t.cellColor(34, 58, 112);
	t.rect(2, 1);
	t.charColor(210, 230, 255);
	t.print('C', -1, 0);
});

userLayer.draw(() => {
	t.clear();
	t.printAlign('center', 'middle');
	t.cellColor(24, 174, 116);
	t.rect(3, 2);
	t.charColor(zipFrameMarker === 0 ? 245 : 50, 255, 232);
	t.print(zipFrameMarker === 0 ? 'X' : 'Y', 0, 0);
});

let tilesetAtlas: HTMLCanvasElement | undefined;
let densityTextmodifier: Textmodifier | undefined;
let densityReady = false;

async function createDensityScene(): Promise<void> {
	if (densityTextmodifier) return;
	densityTextmodifier = textmode.create({
		width: 19,
		height: 17,
		pixelDensity: 2,
		fontSize: 8,
		loadingScreen: { transition: 'none' },
		plugins: [ExportPlugin],
	});
	densityTextmodifier.draw(() => {
		densityTextmodifier!.background(16, 24, 40);
		densityTextmodifier!.printAlign('center', 'middle');
		densityTextmodifier!.cellColor(40, 100, 170);
		densityTextmodifier!.rect(2, 2);
		densityTextmodifier!.charColor(245, 235, 215);
		densityTextmodifier!.print('A', 0, 0);
	});
	densityTextmodifier.setup(async () => {
		await densityTextmodifier!.loadFont(fontURL);
		densityReady = true;
	});
}

async function redrawTwice(modifier: Textmodifier): Promise<void> {
	const previousFrameCount = modifier.frameCount;
	modifier.redraw(2);
	await new Promise<void>((resolve) => {
		const waitForFrames = () => {
			if (modifier.frameCount >= previousFrameCount + 2) resolve();
			else requestAnimationFrame(waitForFrames);
		};
		waitForFrames();
	});
}

async function useTilesetOnBaseLayer(): Promise<void> {
	if (!tilesetAtlas) {
		tilesetAtlas = document.createElement('canvas');
		tilesetAtlas.width = 8;
		tilesetAtlas.height = 8;
		const context = tilesetAtlas.getContext('2d');
		if (!context) throw new Error('A tileset fixture canvas is unavailable.');
		context.fillStyle = '#f5dc8c';
		context.fillRect(1, 1, 6, 6);
	}
	await t.layers.base.loadTileset({
		source: tilesetAtlas,
		columns: 1,
		rows: 1,
		map: ['A'],
		fontSize: 8,
	});
	await redrawTwice(t);
}

async function restoreFontOnBaseLayer(): Promise<void> {
	await t.layers.base.loadFont(fontURL);
	await redrawTwice(t);
}

function pixelsFromCanvas(canvas: HTMLCanvasElement): number[] {
	const reference = document.createElement('canvas');
	reference.width = canvas.width;
	reference.height = canvas.height;
	const context = reference.getContext('2d', { willReadFrequently: true });
	if (!context) throw new Error('A 2D reference context is unavailable.');
	context.drawImage(canvas, 0, 0);
	return Array.from(context.getImageData(0, 0, reference.width, reference.height).data);
}

async function pixelsFromSVG(svg: string): Promise<{ width: number; height: number; pixels: number[] }> {
	const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) throw new Error('A 2D SVG reference context is unavailable.');
		context.drawImage(image, 0, 0);
		return {
			width: canvas.width,
			height: canvas.height,
			pixels: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data),
		};
	} finally {
		URL.revokeObjectURL(url);
	}
}

async function contrastCorner(svg: string): Promise<number[]> {
	const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) throw new Error('A contrast reference context is unavailable.');
		context.fillStyle = '#ff00ff';
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.drawImage(image, 0, 0);
		return Array.from(context.getImageData(0, 0, 1, 1).data);
	} finally {
		URL.revokeObjectURL(url);
	}
}

async function capture(
	modifier: Textmodifier,
	layer: TextmodeLayer,
	options: SVGExportOptions = {}
): Promise<CaptureResult> {
	const visibilityBefore = layer.isVisible();
	const frameCountBefore = modifier.frameCount;
	const canvasPixels = pixelsFromCanvas(modifier.canvas);
	const svg = modifier.toSVG({ background: 'layer', ...options });
	const frameCountAfter = modifier.frameCount;
	const svgRaster = await pixelsFromSVG(svg);
	const contrastPixel = await contrastCorner(svg);
	const targetGrid = layer.grid!;
	const targetLayerPixels = layer.asciiFramebuffer!.readPixels(0);
	const selectedLayer = options.target === 'selected' ? (options.layer ?? modifier.layers.base) : undefined;
	const selectedLayerPixels = selectedLayer?.asciiFramebuffer?.readPixels(0);
	return {
		width: svgRaster.width,
		height: svgRaster.height,
		svg,
		frameCountBefore,
		frameCountAfter,
		canvasPixels,
		svgPixels: svgRaster.pixels,
		targetLayerPixels: Array.from(targetLayerPixels),
		targetLayerWidth: targetGrid.width,
		targetLayerHeight: targetGrid.height,
		contrastCorner: contrastPixel,
		...(selectedLayerPixels
			? {
					selectedLayerPixels: Array.from(selectedLayerPixels),
					selectedLayerWidth: selectedLayer!.width,
					selectedLayerHeight: selectedLayer!.height,
				}
			: {}),
		visibilityBefore,
		visibilityAfter: layer.isVisible(),
	};
}

const api: BrowserFixtureAPI = {
	ready: false,
	t,
	userLayer,
	async capture(options) {
		return capture(t, userLayer, options);
	},
	async captureBaseState(visible, opacity, userBackground) {
		t.layers.base.opacity(opacity);
		if (visible) t.layers.base.show();
		else t.layers.base.hide();
		userLayer.draw(() => {
			if (userBackground) t.background(80, 120, 160);
			else t.clear();
		});
		await redrawTwice(t);
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
		return capture(t, t.layers.base, { background: 'layer' });
	},
	async captureDensity(target = 'all') {
		await createDensityScene();
		while (!densityReady || !densityTextmodifier || densityTextmodifier.loading._shouldRender) {
			await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		}
		const previousFrameCount = densityTextmodifier.frameCount;
		densityTextmodifier.redraw(2);
		await new Promise<void>((resolve) => {
			const waitForFrames = () => {
				if (densityTextmodifier!.frameCount >= previousFrameCount + 2) resolve();
				else requestAnimationFrame(waitForFrames);
			};
			waitForFrames();
		});
		return capture(densityTextmodifier, densityTextmodifier.layers.base, { target, background: 'layer' });
	},
	async captureAdditive(alpha) {
		t.draw(() => {
			t.background(0, 0, 0, 0);
			t.printAlign('center', 'middle');
			t.cellColor(80, 40, 20, alpha);
			t.rect(3, 2);
		});
		userLayer.opacity(1);
		userLayer.blendMode(LayerBlendMode.ADDITIVE);
		userLayer.draw(() => {
			t.clear();
			t.printAlign('center', 'middle');
			t.cellColor(20, 40, 80, alpha);
			t.rect(3, 2);
		});
		const previousFrameCount = t.frameCount;
		t.redraw(2);
		await new Promise<void>((resolve) => {
			const waitForFrames = () => {
				if (t.frameCount >= previousFrameCount + 2) resolve();
				else requestAnimationFrame(waitForFrames);
			};
			waitForFrames();
		});
		return capture(t, userLayer, { background: 'transparent' });
	},
	async setBlendMode(name) {
		const mode = LayerBlendMode[name];
		if (typeof mode !== 'number') throw new Error(`Unknown blend mode: ${name}`);
		userLayer.blendMode(mode);
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	},
	async setUserVisibility(visible) {
		if (visible) userLayer.show();
		else userLayer.hide();
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	},
	async setUserOpacity(opacity) {
		userLayer.opacity(opacity);
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	},
	showOverlay() {
		t.exportOverlay.show();
	},
	async showTilesetOverlay() {
		await useTilesetOnBaseLayer();
		t.exportOverlay.show();
	},
	async restoreTilesetFont() {
		await restoreFontOnBaseLayer();
	},
	async setUserOffsetAndRotation() {
		userLayer.offset(1.5, 2.25);
		userLayer.rotateZ(13);
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	},
	async exportTileset(target) {
		await useTilesetOnBaseLayer();
		try {
			t.toSVG({ target });
			return { success: true };
		} catch (error) {
			return { success: false, message: error instanceof Error ? error.message : String(error) };
		}
	},
	async zipTileset(target) {
		await useTilesetOnBaseLayer();
		try {
			await t.toZipBlob({
				format: 'svg',
				filename: `tileset-${target}`,
				frameCount: 1,
				frameOptions: { target },
			});
			return { success: true };
		} catch (error) {
			const typed = error as Error & { code?: string };
			return { success: false, message: typed.message, code: typed.code };
		}
	},
	async zipCapture(target = 'all') {
		try {
			const blob = await t.toZipBlob({
				format: 'svg',
				filename: `browser-${target}`,
				frameCount: 2,
				frameRate: 2,
				frameOptions: { target, background: 'layer' },
				prepareFrame: ({ frameIndex }) => {
					zipFrameMarker = frameIndex;
				},
			});
			return { success: true, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
		} catch (error) {
			const typed = error as Error & { code?: string };
			return { success: false, message: typed.message, code: typed.code };
		}
	},
};

window.multiLayerSVG = api;

void t.setup(async () => {
	await t.loadFont(fontURL);
	await userLayer.loadFont(fontURL);
	api.ready = true;
});
