/**
 * @title ExportPlugin.svgExport
 */
const fontSource = 'https://cdn.jsdelivr.net/gh/damianvila/font-bescii@v2.0/fonts/v2.0/Bescii-Mono.ttf';
const size = window.innerWidth < 700 ? 8 : 16;
const t = textmode.create({
	width: window.innerWidth,
	height: window.innerHeight,
	fontSize: size,
	fontSource,
	plugins: [ExportPlugin],
});
const labelLayer = t.layers.add({ fontSize: size, fontSource });
labelLayer.blendMode(t.BLEND_SCREEN);
labelLayer.offset(5, -3);
labelLayer.opacity(0.9);
t.exportOverlay.hide();
let status = 'CLICK TO SAVE SVG';
function drawLabel(rows) {
	const left = -Math.floor((labelLayer.grid.cols - 1) / 2) + 2;
	const top = -Math.floor(labelLayer.grid.rows / 2) + 2;
	const width = Math.max(...rows.map(([text]) => text.length)) + 2;
	t.printAlign('left', 'top');
	t.push();
	t.cellColor(6, 10, 22);
	t.charColor(6, 10, 22);
	for (let row = 0; row < rows.length + 2; row++) {
		t.print('#'.repeat(width), left, top + row);
	}
	rows.forEach(([text, color], index) => {
		t.charColor(...color);
		t.print(text, left + 1, top + 1 + index);
	});
	t.pop();
}
t.draw(() => {
	t.background(8, 12, 28);
	t.cellColor(0, 0, 0, 0);
	t.printAlign('left', 'top');
	const halfCols = Math.floor(t.grid.cols / 2);
	const halfRows = Math.floor(t.grid.rows / 2);
	for (let y = -halfRows; y <= halfRows; y++) {
		for (let x = -halfCols; x <= halfCols; x++) {
			const ridge = Math.sin(x * 0.15) * 3 + Math.sin(x * 0.06 + 1) * 4;
			const depth = y - ridge;
			if (depth < 0) {
				if ((x * 13 + y * 7) % 37 === 0) {
					t.charColor(240, 205, 150);
					t.print('.', x, y);
				}
				continue;
			}
			const shimmer = Math.sin(x * 0.25 + y * 0.5 - t.frameCount * 0.025);
			t.charColor(55 + depth * 3, 135 + shimmer * 35, 200 + shimmer * 35);
			t.print(shimmer > 0.5 ? '~' : shimmer > -0.4 ? ':' : '.', x, y);
		}
	}
});
function saveSVG(selected = false) {
	try {
		const options = selected ? { target: 'selected', layer: t.layers.base } : { background: 'layer' };
		const svg = t.toSVG(options);
		t.saveSVG({ ...options, filename: selected ? 'character-landscape-base' : 'character-landscape' });
		status = `${selected ? 'BASE SVG' : 'SVG'} ${svg.length} CHARS SAVED`;
	} catch (error) {
		status = error instanceof Error ? error.message : 'SVG EXPORT FAILED';
	}
}
function exportGesture(position) {
	saveSVG(position.x < 0);
}
t.mousePressed(({ position }) => exportGesture(position));
t.touchStarted(({ touch }) => exportGesture(touch));
labelLayer.draw(() => {
	t.clear();
	drawLabel([
		['EXPORTPLUGIN.SVGEXPORT', [120, 240, 180]],
		['CONCEPT: CHARACTER SVG', [140, 210, 255]],
		['Vector paths with screen blending.', [140, 160, 190]],
		['RIGHT: ALL LAYERS', [140, 160, 190]],
		['LEFT: BASE ONLY', [140, 160, 190]],
		[`STATUS: ${status.slice(0, 30)}`, [140, 255, 200]],
	]);
});
t.windowResized(() => {
	t.resizeCanvas(window.innerWidth, window.innerHeight);
	const nextSize = window.innerWidth < 700 ? 8 : 16;
	t.fontSize(nextSize);
	for (const layer of t.layers.all) layer.fontSize(nextSize);
});
