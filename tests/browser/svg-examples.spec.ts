import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test, type Download, type Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import type { Textmodifier } from 'textmode.js';

type ExampleWindow = Window & { svgExample?: Textmodifier };

async function openExample(page: Page, name: string): Promise<void> {
	const fontPath = fileURLToPath(new URL('./assets/Bescii-Mono.ttf', import.meta.url));
	await page.route('https://cdn.jsdelivr.net/gh/damianvila/font-bescii@v2.0/fonts/v2.0/Bescii-Mono.ttf', (route) =>
		route.fulfill({ path: fontPath, headers: { 'Access-Control-Allow-Origin': '*' } })
	);
	await page.route(`**/ExportPlugin/${name}/sketch.js`, async (route) => {
		const response = await route.fetch();
		await route.fulfill({ response, body: `${await response.text()}\nwindow.svgExample = t;` });
	});
	await page.goto(`/examples/sketch.html?group=ExportPlugin&entry=${name}`);
	await page.waitForFunction(() => ((window as ExampleWindow).svgExample?.frameCount ?? 0) >= 2);
}

async function clickCell(page: Page, x: number, y: number): Promise<void> {
	const point = await page.evaluate(
		([column, row]) => {
			const t = (window as ExampleWindow).svgExample!;
			const grid = t.layers.base.grid!;
			const bounds = t.canvas.getBoundingClientRect();
			const pixelX = grid.offsetX + (Math.floor((grid.cols - 1) / 2) + column + 0.5) * grid.cellWidth;
			const pixelY = grid.offsetY + (Math.floor(grid.rows / 2) + row + 0.5) * grid.cellHeight;
			return {
				x: bounds.left + (pixelX / t.canvas.width) * bounds.width,
				y: bounds.top + (pixelY / t.canvas.height) * bounds.height,
			};
		},
		[x, y] as const
	);
	await page.mouse.click(point.x, point.y);
}

async function downloadAfter(page: Page, action: () => Promise<void>): Promise<Download> {
	const download = page.waitForEvent('download');
	await action();
	return download;
}

test('downloads both SVG targets from the gallery example', async ({ page }) => {
	await openExample(page, 'svgExport');
	const all = await downloadAfter(page, () => clickCell(page, 4, 0));
	expect(all.suggestedFilename()).toBe('character-landscape.svg');
	expect(await readFile(await all.path(), 'utf8')).toContain('id="textmode-layer-1"');
	const selected = await downloadAfter(page, () => clickCell(page, -4, 0));
	expect(selected.suggestedFilename()).toBe('character-landscape-base.svg');
	expect(await readFile(await selected.path(), 'utf8')).toContain('id="ascii-cells"');
});

test('downloads a ZIP of layered SVG frames from the gallery example', async ({ page }) => {
	await openExample(page, 'zipSequence');
	const row = await page.evaluate(() => Math.floor((window as ExampleWindow).svgExample!.grid!.rows / 2) - 2);
	const download = await downloadAfter(page, () => clickCell(page, 12, row));
	expect(download.suggestedFilename()).toBe('packed-svg-frames.zip');
	const archive = unzipSync(await readFile(await download.path()));
	const paths = Object.keys(archive);
	expect(paths[0]).toBe('packed-svg-frames/manifest.json');
	const frames = paths.filter((path) => path.endsWith('.svg'));
	expect(frames).toHaveLength(8);
	expect(new TextDecoder().decode(archive[frames[0]!])).toContain('id="textmode-layer-1"');
});

test('downloads the selected SVG preset and the reset all-layer default', async ({ page }) => {
	await openExample(page, 'defaults');
	await clickCell(page, -18, 7);
	const target = page.locator('#textmode-export-svg-target');
	const save = page.getByRole('button', { name: 'download file' });
	await expect(target).toHaveValue('selected');
	const selected = await downloadAfter(page, () => save.click());
	expect(await readFile(await selected.path(), 'utf8')).toContain('id="ascii-cells"');
	await clickCell(page, -9, 13);
	await page.locator('#textmode-export-format').selectOption('svg');
	await expect(target).toHaveValue('all');
	const all = await downloadAfter(page, () => save.click());
	expect(await readFile(await all.path(), 'utf8')).toContain('id="textmode-layer-1"');
});
