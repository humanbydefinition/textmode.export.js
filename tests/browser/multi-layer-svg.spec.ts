import { expect, test, type Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import type { TextmodeLayer, Textmodifier } from 'textmode.js';
import type { SVGExportOptions, SVGExportTarget } from '../../src/exporters/svg/types.js';

interface BrowserCapture {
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

interface BrowserAPI {
	ready: boolean;
	t: Textmodifier;
	userLayer: TextmodeLayer;
	capture(options?: Pick<SVGExportOptions, 'target' | 'background'>): Promise<BrowserCapture>;
	captureDensity(target?: SVGExportTarget): Promise<BrowserCapture>;
	setBlendMode(name: string): Promise<void>;
	captureAdditive(alpha: number): Promise<BrowserCapture>;
	captureBaseState(visible: boolean, opacity: number, userBackground: boolean): Promise<BrowserCapture>;
	setUserVisibility(visible: boolean): Promise<void>;
	setUserOpacity(opacity: number): Promise<void>;
	showOverlay(): void;
	showTilesetOverlay(): Promise<void>;
	restoreTilesetFont(): Promise<void>;
	setUserOffsetAndRotation(): Promise<void>;
	exportTileset(target: SVGExportTarget): Promise<{ success: boolean; message?: string }>;
	zipTileset(target: SVGExportTarget): Promise<{ success: boolean; message?: string; code?: string }>;
	zipCapture(target?: SVGExportTarget): Promise<{
		success: boolean;
		message?: string;
		code?: string;
		bytes?: number[];
	}>;
}

type BrowserWindow = Window & { multiLayerSVG: BrowserAPI };

async function openFixture(page: Page): Promise<void> {
	await page.goto('/tests/browser/fixtures/multi-layer-svg.html');
	await page.waitForFunction(() => Boolean((window as BrowserWindow).multiLayerSVG?.ready));
	await page.waitForFunction(() => !(window as BrowserWindow).multiLayerSVG.t.loading._shouldRender);
	const frameCount = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.t.frameCount);
	await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.t.redraw(2));
	await page.waitForFunction(
		(previous) => (window as BrowserWindow).multiLayerSVG.t.frameCount >= previous + 2,
		frameCount
	);
	await page.evaluate(
		() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
	);
}

async function capture(page: Page, options?: Pick<SVGExportOptions, 'target' | 'background'>): Promise<BrowserCapture> {
	return page.evaluate(
		async (captureOptions) => (window as BrowserWindow).multiLayerSVG.capture(captureOptions),
		options
	);
}

function pixel(pixels: readonly number[], width: number, x: number, y: number): number[] {
	const start = (y * width + x) * 4;
	return [pixels[start]!, pixels[start + 1]!, pixels[start + 2]!, pixels[start + 3]!];
}

function compareFlatPixels(reference: readonly number[], output: readonly number[], width: number, height: number) {
	let compared = 0;
	let maximumChannelDifference = 0;
	let worstPixel: { x: number; y: number; reference: number[]; actual: number[] } | undefined;
	for (let y = 2; y < height - 2; y++) {
		for (let x = 2; x < width - 2; x++) {
			const center = pixel(reference, width, x, y);
			if (center[3] === 0) continue;
			let flat = true;
			for (let dy = -2; dy <= 2 && flat; dy++) {
				for (let dx = -2; dx <= 2; dx++) {
					if (pixel(reference, width, x + dx, y + dy).some((channel, index) => channel !== center[index])) {
						flat = false;
						break;
					}
				}
			}
			if (!flat) continue;
			const actual = pixel(output, width, x, y);
			const difference = Math.max(...actual.map((channel, index) => Math.abs(channel - center[index]!)));
			if (difference > maximumChannelDifference) {
				maximumChannelDifference = difference;
				worstPixel = { x, y, reference: center, actual };
			}
			compared++;
		}
	}
	return { compared, maximumChannelDifference, worstPixel };
}

test('captures the full stack at canvas size', async ({ page }) => {
	await openFixture(page);
	const result = await capture(page);

	expect(result.width).toBe(41);
	expect(result.height).toBe(67);
	expect(result.svg).toContain('id="textmode-scene"');
	expect(result.svg).toContain('id="textmode-layer-1"');
	expect(result.svg).toContain('mix-blend-mode:screen');
	expect(result.frameCountAfter).toBe(result.frameCountBefore);
	expect(result.visibilityAfter).toBe(result.visibilityBefore);
	expect(result.svgPixels).toHaveLength(result.width * result.height * 4);
});

test('matches the settled canvas pixels in Chromium', async ({ page, browserName }) => {
	test.skip(
		browserName !== 'chromium',
		'Firefox and WebKit rasterize this SVG blend sample differently from the canvas.'
	);
	await openFixture(page);
	const result = await capture(page);
	const fidelity = compareFlatPixels(result.canvasPixels, result.svgPixels, result.width, result.height);
	expect(fidelity.compared).toBeGreaterThan(20);
	expect(fidelity.maximumChannelDifference, JSON.stringify(fidelity.worstPixel)).toBeLessThanOrEqual(2);
});

test('preserves the base backdrop as base opacity changes', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Canvas pixel capture differs in headless Firefox and WebKit.');
	await openFixture(page);
	for (const opacity of [1, 0.5, 0]) {
		const result = await page.evaluate(
			(value) => (window as BrowserWindow).multiLayerSVG.captureBaseState(true, value, false),
			opacity
		);
		const fidelity = compareFlatPixels(result.canvasPixels, result.svgPixels, result.width, result.height);
		expect(pixel(result.canvasPixels, result.width, 0, 0), `canvas backdrop at opacity ${opacity}`).toEqual([
			18, 30, 48, 255,
		]);
		expect(pixel(result.svgPixels, result.width, 0, 0), `SVG backdrop at opacity ${opacity}`).toEqual([
			18, 30, 48, 255,
		]);
		expect(fidelity.compared).toBeGreaterThan(20);
		expect(fidelity.maximumChannelDifference, JSON.stringify(fidelity.worstPixel)).toBeLessThanOrEqual(2);
	}
});

test('matches the hidden base backdrop after upper-layer background changes', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Canvas pixel capture differs in headless Firefox and WebKit.');
	await openFixture(page);
	const supported = await page.evaluate(
		() => 'compositeBackground' in (window as BrowserWindow).multiLayerSVG.t.layers
	);
	test.skip(!supported, 'Requires textmode.js with layers.compositeBackground.');
	const cleared = await page.evaluate(() =>
		(window as BrowserWindow).multiLayerSVG.captureBaseState(false, 1, false)
	);
	expect(cleared.visibilityBefore).toBe(false);
	expect(cleared.visibilityAfter).toBe(false);
	expect(cleared.svg).toContain('id="textmode-base"');
	expect(cleared.svg).toContain('display="none"');
	expect(pixel(cleared.canvasPixels, cleared.width, 0, 0)).toEqual([0, 0, 0, 0]);
	expect(pixel(cleared.svgPixels, cleared.width, 0, 0)).toEqual([0, 0, 0, 0]);

	const colored = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.captureBaseState(false, 1, true));
	const canvas = pixel(colored.canvasPixels, colored.width, 0, 0);
	const svg = pixel(colored.svgPixels, colored.width, 0, 0);
	expect(canvas[3]).toBe(255);
	expect(svg[3]).toBe(255);
	expect(Math.max(...canvas.map((channel, i) => Math.abs(channel - svg[i]!)))).toBeLessThanOrEqual(2);
});

test('rejects a hidden base backdrop if the renderer cannot provide it', async ({ page }) => {
	await openFixture(page);
	const supported = await page.evaluate(
		() => 'compositeBackground' in (window as BrowserWindow).multiLayerSVG.t.layers
	);
	test.skip(supported, 'The renderer provides the actual composite background.');
	const message = await page.evaluate(async () => {
		try {
			await (window as BrowserWindow).multiLayerSVG.captureBaseState(false, 1, false);
			return '';
		} catch (error) {
			return (error as Error).message;
		}
	});
	expect(message).toContain('requires a textmode.js version that exposes layers.compositeBackground');
});

test('uses backing-store dimensions at pixel density two', async ({ page }) => {
	await openFixture(page);
	const result = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.captureDensity());
	const selected = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.captureDensity('selected'));
	expect(result.width).toBe(38);
	expect(result.height).toBe(34);
	expect(result.canvasPixels).toHaveLength(result.width * result.height * 4);
	expect(selected.width).toBe(result.targetLayerWidth);
	expect(selected.height).toBe(result.targetLayerHeight);
	const selectedFidelity = compareFlatPixels(
		selected.selectedLayerPixels!,
		selected.svgPixels,
		selected.width,
		selected.height
	);
	expect(selectedFidelity.compared).toBeGreaterThan(20);
	expect(selectedFidelity.maximumChannelDifference).toBeLessThanOrEqual(2);
});

test('preserves transparent SVG isolation over a contrasting background', async ({ page }) => {
	await openFixture(page);
	const transparent = await capture(page, { background: 'transparent' });
	expect(transparent.contrastCorner).toEqual([255, 0, 255, 255]);
});

test('keeps selected SVG output at its grid size and matches the layer framebuffer', async ({ page }) => {
	await openFixture(page);
	const result = await capture(page, { target: 'selected' });

	expect(result.width).toBe(result.selectedLayerWidth);
	expect(result.height).toBe(result.selectedLayerHeight);
	expect(result.width).toBeLessThan(41);
	expect(result.svg).toContain('id="ascii-cells"');
	expect(result.svg).not.toContain('id="textmode-scene"');
	const source = result.selectedLayerPixels;
	expect(source).toBeDefined();
	const fidelity = compareFlatPixels(source!, result.svgPixels, result.width, result.height);
	expect(fidelity.compared).toBeGreaterThan(20);
	expect(fidelity.maximumChannelDifference).toBeLessThanOrEqual(2);
});

test('matches mapped CSS blend modes on flat opaque swatches in Chromium', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Firefox and WebKit rasterize SVG blend modes differently from the canvas.');
	await openFixture(page);
	const modes = [
		'NORMAL',
		'MULTIPLY',
		'SCREEN',
		'DARKEN',
		'LIGHTEN',
		'OVERLAY',
		'DIFFERENCE',
		'EXCLUSION',
		'SOFT_LIGHT',
		'HARD_LIGHT',
		'COLOR_DODGE',
		'COLOR_BURN',
		'HSL_HUE',
		'HSL_SATURATION',
		'HSL_COLOR',
		'HSL_LUMINOSITY',
	];
	for (const mode of modes) {
		await page.evaluate(async (name) => (window as BrowserWindow).multiLayerSVG.setBlendMode(name), mode);
		const result = await capture(page);
		const fidelity = compareFlatPixels(result.canvasPixels, result.svgPixels, result.width, result.height);
		expect(fidelity.compared, `${mode} has flat comparison samples`).toBeGreaterThan(20);
		expect(
			fidelity.maximumChannelDifference,
			`${mode} flat pixel difference: ${JSON.stringify(fidelity.worstPixel)}`
		).toBeLessThanOrEqual(2);
	}
});

test('matches opaque additive swatches and records its partial-alpha difference in Chromium', async ({
	page,
	browserName,
}) => {
	test.skip(browserName !== 'chromium', 'SVG image rasterizers differ across browsers for CSS blend modes.');
	await openFixture(page);
	const opaque = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.captureAdditive(255));
	const opaqueFidelity = compareFlatPixels(opaque.canvasPixels, opaque.svgPixels, opaque.width, opaque.height);
	expect(opaqueFidelity.compared).toBeGreaterThan(20);
	expect(opaqueFidelity.maximumChannelDifference, JSON.stringify(opaqueFidelity.worstPixel)).toBeLessThanOrEqual(2);

	const translucent = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.captureAdditive(128));
	let alphaDifferenceCount = 0;
	let maximumAlphaDifference = 0;
	for (let index = 3; index < translucent.canvasPixels.length; index += 4) {
		const difference = Math.abs(translucent.canvasPixels[index]! - translucent.svgPixels[index]!);
		if (difference > 0) alphaDifferenceCount++;
		maximumAlphaDifference = Math.max(maximumAlphaDifference, difference);
	}
	expect(alphaDifferenceCount).toBeGreaterThan(20);
	expect(maximumAlphaDifference).toBeGreaterThan(32);
});

test('reports CSS blend mode support when the SVG is inline', async ({ page, browserName }) => {
	await openFixture(page);
	const result = await capture(page);
	const support = await page.evaluate((source) => {
		const container = document.createElement('div');
		container.innerHTML = source;
		document.body.append(container);
		const layer = container.querySelector<SVGGElement>('#textmode-layer-1');
		if (!layer) throw new Error('The inline SVG layer group was not found.');
		return {
			computedScreen: getComputedStyle(layer).mixBlendMode,
			screen: CSS.supports('mix-blend-mode', 'screen'),
			hue: CSS.supports('mix-blend-mode', 'hue'),
			luminosity: CSS.supports('mix-blend-mode', 'luminosity'),
			additive: CSS.supports('mix-blend-mode', 'plus-lighter'),
		};
	}, result.svg);
	console.log(`${browserName} inline SVG blend support: ${JSON.stringify(support)}`);
	expect(support.computedScreen).toBe('screen');
	expect(support.screen).toBe(true);
});

test('keeps hidden and zero-opacity unsupported modes harmless and exports rotated placement', async ({ page }) => {
	await openFixture(page);
	const normal = await capture(page);
	await page.evaluate(async () => {
		const api = (window as BrowserWindow).multiLayerSVG;
		await api.setBlendMode('DIVIDE');
		await api.setUserVisibility(false);
	});
	const hidden = await capture(page);
	expect(hidden.svg).toContain('data-visible="false"');
	expect(hidden.svg).toContain('display="none"');
	expect(hidden.svgPixels).not.toEqual(normal.svgPixels);

	await page.evaluate(async () => {
		const api = (window as BrowserWindow).multiLayerSVG;
		await api.setUserVisibility(true);
		await api.setUserOpacity(0);
	});
	const zeroOpacity = await capture(page);
	expect(zeroOpacity.svg).toContain('data-blend-mode="divide"');
	expect(zeroOpacity.svg).toContain('opacity="0"');
	expect(zeroOpacity.svgPixels).toEqual(hidden.svgPixels);

	await page.evaluate(async () => {
		const api = (window as BrowserWindow).multiLayerSVG;
		await api.setUserOpacity(0.75);
		await api.setBlendMode('SCREEN');
		await api.setUserOffsetAndRotation();
	});
	const rotated = await capture(page);
	expect(rotated.svg).toContain('data-rotation-z="13"');
	expect(rotated.svg).toContain('rotate(-13');
	const fidelity = compareFlatPixels(rotated.canvasPixels, rotated.svgPixels, rotated.width, rotated.height);
	expect(fidelity.compared).toBeGreaterThan(20);
	expect(fidelity.maximumChannelDifference).toBeLessThanOrEqual(40);
});

test('rejects tileset layers in selected, full-stack, and ZIP SVG exports', async ({ page }) => {
	await openFixture(page);
	for (const target of ['selected', 'all'] as const) {
		const result = await page.evaluate(
			(mode) => (window as BrowserWindow).multiLayerSVG.exportTileset(mode),
			target
		);
		expect(result).toEqual({
			success: false,
			message:
				'[textmode-export] SVG export only supports TextmodeFont layers; layer "base" uses a TextmodeTileset.',
		});
	}
	const zip = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.zipTileset('all'));
	expect(zip).toMatchObject({
		success: false,
		code: 'ZIP_EXPORT_FAILED',
		message: '[textmode-export] SVG export only supports TextmodeFont layers; layer "base" uses a TextmodeTileset.',
	});
});

test('announces tileset rejection in the overlay and recovers after loading a font', async ({ page, browserName }) => {
	await openFixture(page);
	if (browserName === 'chromium') {
		await page
			.context()
			.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:5174' });
	} else {
		await page.evaluate(() => {
			const clipboard = { value: '' };
			Object.defineProperty(window, '__testClipboard', { configurable: true, value: clipboard });
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value: {
					writeText: async (value: string) => {
						clipboard.value = value;
					},
					readText: async () => clipboard.value,
				},
			});
		});
	}
	await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.showTilesetOverlay());
	await page.locator('#textmode-export-format:visible').selectOption('svg');
	const copyButton = page.getByRole('button', { name: 'copy to clipboard' });
	const status = page.getByRole('status');
	const clickCopy = () =>
		browserName === 'webkit'
			? copyButton.evaluate((button: HTMLButtonElement) => button.click())
			: copyButton.click();

	await clickCopy();
	await expect(status).toContainText('only supports TextmodeFont layers');
	await expect(copyButton).toBeEnabled();

	await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.restoreTilesetFont());
	await clickCopy();
	await expect(status).toBeHidden();
	await expect(copyButton).toBeEnabled();
	const clipboard = await page.evaluate(() => {
		const testClipboard = (window as Window & { __testClipboard?: { value: string } }).__testClipboard;
		return testClipboard?.value ?? navigator.clipboard.readText();
	});
	expect(clipboard).toContain('<svg');
	expect(clipboard).toContain('id="textmode-scene"');
});

test('announces SVG failures, restores controls, keeps keyboard layer selection, and copies a successful retry', async ({
	page,
	browserName,
}) => {
	await openFixture(page);
	if (browserName === 'chromium') {
		await page
			.context()
			.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:5174' });
	} else {
		await page.evaluate(() => {
			const clipboard = { value: '' };
			Object.defineProperty(window, '__testClipboard', { configurable: true, value: clipboard });
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value: {
					writeText: async (value: string) => {
						clipboard.value = value;
					},
					readText: async () => clipboard.value,
				},
			});
		});
	}
	await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.showOverlay());
	await page.locator('#textmode-export-format').selectOption('svg');

	const target = page.locator('#textmode-export-svg-target');
	const layer = page.locator('#textmode-export-svg-layer');
	await expect(target).toHaveValue('all');
	await expect(layer).toBeDisabled();
	await expect(layer).toBeHidden();
	await page.locator('#textmode-export-format').focus();
	await page.keyboard.press('Tab');
	await expect(target).toBeFocused();
	await target.selectOption('selected');
	await expect(target).toHaveValue('selected');
	await expect(layer).toBeEnabled();
	await expect(layer).toBeVisible();
	await layer.focus();
	await target.selectOption('all');
	await expect(target).toHaveValue('all');
	await expect(target).toBeFocused();
	await expect(layer).toBeDisabled();
	await expect(layer).toBeHidden();

	await page.evaluate(async () => (window as BrowserWindow).multiLayerSVG.setBlendMode('DIVIDE'));
	const downloadButton = page.getByRole('button', { name: 'download file' });
	const status = page.getByRole('status');
	if (browserName !== 'webkit') {
		const downloads: unknown[] = [];
		page.on('download', (download) => downloads.push(download));
		await downloadButton.click();
		await expect(status).toContainText('does not support the divide blend mode');
		await expect(downloadButton).toBeEnabled();
		expect(downloads).toHaveLength(0);

		await target.selectOption('selected');
		const selectedDownload = page.waitForEvent('download');
		await downloadButton.click();
		expect((await selectedDownload).suggestedFilename()).toMatch(/\.svg$/);
	}

	await target.selectOption('all');
	const copyButton = page.getByRole('button', { name: 'copy to clipboard' });
	const clickCopy = () =>
		browserName === 'webkit'
			? copyButton.evaluate((button: HTMLButtonElement) => button.click())
			: copyButton.click();
	await clickCopy();
	await expect(status).toContainText('does not support the divide blend mode');
	await expect(copyButton).toBeEnabled();

	await page.evaluate(async () => (window as BrowserWindow).multiLayerSVG.setBlendMode('SCREEN'));
	await clickCopy();
	await expect(status).toBeHidden();
	const clipboard = await page.evaluate(() => {
		const testClipboard = (window as Window & { __testClipboard?: { value: string } }).__testClipboard;
		return testClipboard?.value ?? navigator.clipboard.readText();
	});
	expect(clipboard).toContain('<svg');
	expect(clipboard).toContain('id="textmode-layer-1"');
});

test('ignores a clipboard failure from the previous format', async ({ page }) => {
	await openFixture(page);
	await page.evaluate(() => {
		const browser = window as BrowserWindow & { rejectClipboard?: (error: Error) => void };
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: {
				writeText: () =>
					new Promise<void>((_resolve, reject) => {
						browser.rejectClipboard = reject;
					}),
			},
		});
		browser.multiLayerSVG.showOverlay();
	});
	const format = page.locator('#textmode-export-format');
	const copy = page.getByRole('button', { name: 'copy to clipboard' });
	await format.selectOption('svg');
	await copy.evaluate((button: HTMLButtonElement) => button.click());
	await expect(page.getByRole('button', { name: 'copying…' })).toBeDisabled();

	await format.selectOption('txt');
	await page.evaluate(async () => {
		const browser = window as BrowserWindow & { rejectClipboard?: (error: Error) => void };
		browser.rejectClipboard!(new Error('Delayed SVG clipboard failure.'));
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
	});

	await expect(copy).toBeEnabled();
	await expect(page.getByRole('status')).toBeHidden();
});

test('prepares SVG frame zero before validating its blend mode and selected grid', async ({ page }) => {
	await openFixture(page);
	const archives = await page.evaluate(async () => {
		const { t, userLayer, setBlendMode } = (window as BrowserWindow).multiLayerSVG;
		await setBlendMode('DIVIDE');
		const all = await t.toZipBlob({
			format: 'svg',
			filename: 'prepared-stack',
			frameCount: 1,
			prepareFrame: () => {
				userLayer.blendMode(t.BLEND_SCREEN);
			},
		});
		const originalWidth = t.layers.base.grid!.width;
		const selected = await t.toZipBlob({
			format: 'svg',
			filename: 'prepared-selected',
			frameCount: 1,
			frameOptions: { target: 'selected' },
			prepareFrame: () => {
				t.layers.base.grid!.cols = 3;
			},
		});
		const gridWidth = t.layers.base.grid!.width;
		return {
			all: Array.from(new Uint8Array(await all.arrayBuffer())),
			selected: Array.from(new Uint8Array(await selected.arrayBuffer())),
			originalWidth,
			gridWidth,
		};
	});

	const all = unzipSync(Uint8Array.from(archives.all));
	expect(new TextDecoder().decode(all['prepared-stack/frames/frame-000001.svg'])).toContain('mix-blend-mode:screen');
	const selected = unzipSync(Uint8Array.from(archives.selected));
	expect(Object.keys(selected)[0]).toBe('prepared-selected/manifest.json');
	const manifest = JSON.parse(new TextDecoder().decode(selected['prepared-selected/manifest.json']));
	expect(archives.gridWidth).not.toBe(archives.originalWidth);
	expect(manifest.width).toBe(archives.gridWidth);
	expect(new TextDecoder().decode(selected['prepared-selected/frames/frame-000001.svg'])).toContain(
		`<svg width="${archives.gridWidth}"`
	);
});

test('recovers after ZIP blend failure and writes SVG bytes that match both manifest targets', async ({ page }) => {
	await openFixture(page);
	await page.evaluate(async () => (window as BrowserWindow).multiLayerSVG.setBlendMode('DIVIDE'));
	const failure = await page.evaluate(() => (window as BrowserWindow).multiLayerSVG.zipCapture('all'));
	expect(failure).toMatchObject({ success: false, code: 'ZIP_EXPORT_FAILED' });
	expect(failure.message).toContain('does not support the divide blend mode');

	await page.evaluate(async () => (window as BrowserWindow).multiLayerSVG.setBlendMode('SCREEN'));
	for (const target of ['all', 'selected'] as const) {
		const result = await page.evaluate((mode) => (window as BrowserWindow).multiLayerSVG.zipCapture(mode), target);
		expect(result.success).toBe(true);
		const archive = unzipSync(Uint8Array.from(result.bytes!));
		const root = `browser-${target}`;
		const manifest = JSON.parse(new TextDecoder().decode(archive[`${root}/manifest.json`])) as {
			width: number;
			height: number;
			frameCount: number;
		};
		const framePaths = Object.keys(archive)
			.filter((path) => path.endsWith('.svg'))
			.sort();
		expect(framePaths).toHaveLength(2);
		expect(Object.keys(archive)[0]).toBe(`${root}/manifest.json`);
		expect(manifest.frameCount).toBe(2);
		const frames = framePaths.map((path) => new TextDecoder().decode(archive[path]!));
		for (const svg of frames) {
			const size = svg.match(/<svg width="([^"]+)" height="([^"]+)"/);
			expect(size).not.toBeNull();
			expect(Number(size![1])).toBe(manifest.width);
			expect(Number(size![2])).toBe(manifest.height);
			expect(svg).toContain(target === 'all' ? 'textmode-scene' : 'ascii-cells');
		}
		expect(frames[0]).not.toBe(frames[1]);
		if (target === 'all') {
			expect(manifest).toMatchObject({ width: 41, height: 67 });
			expect(frames[0]).toContain('#f5ffe8');
			expect(frames[0]).not.toContain('#32ffe8');
			expect(frames[1]).toContain('#32ffe8');
			expect(frames[1]).not.toContain('#f5ffe8');
		} else {
			const grid = await page.evaluate(() => {
				const api = (window as BrowserWindow).multiLayerSVG;
				const grid = api.t.layers.base.grid!;
				return { width: grid.width, height: grid.height };
			});
			expect(manifest).toMatchObject(grid);
		}
	}
});
