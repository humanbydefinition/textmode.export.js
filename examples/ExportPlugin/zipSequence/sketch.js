/**
 * @title ExportPlugin.zipSequence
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
labelLayer.offset(3, 0);
t.exportOverlay.hide();
const frameRate = 8;
const controlRow = () => Math.floor(t.grid.rows / 2) - 2;
let status = 'CHOOSE A FORMAT BELOW',
	busy = false;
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
	t.background(14, 10, 6);
	t.printAlign('left', 'top');
	const time = t.frameCount * 0.2;
	const halfCols = Math.floor(t.grid.cols / 2);
	const firstRow = 9 - Math.floor(t.grid.rows / 2);
	const gap = (controlRow() - 3 - firstRow) / 6;
	for (let row = 0; row < 7; row++) {
		const y = firstRow + row * gap;
		for (let i = 0; i < 9; i++) {
			const x = -halfCols + 2 + ((i * 9 + time * (1 + row * 0.12)) % (t.grid.cols - 8));
			t.charColor(190 + row * 8, 150 + row * 10, 70);
			t.print('[#]', Math.round(x), y);
		}
	}
	t.printAlign('center', 'center');
	t.print('[ PNG BLOB ]  [ PNG PACK ]  [ SVG PACK ]', 0, controlRow());
});
function onProgress(progress) {
	status = `${progress.state.toUpperCase()} ${progress.frameIndex}/${progress.totalFrames}`;
}
async function run(name) {
	if (busy) return;
	busy = true;
	try {
		const format = name === 'SVG' ? 'svg' : 'png';
		const frameOptions = format === 'svg' ? { background: 'layer' } : { scale: 1 };
		const options = { format, frameCount: 8, frameRate, frameOptions, onProgress };
		if (name === 'BLOB') {
			const blob = await t.toZipBlob(options);
			status = `ZIP ${(blob.size / 1024).toFixed(1)} KB IN MEMORY`;
		} else {
			await t.saveZip({ ...options, filename: `packed-${format}-frames` });
			status = 'ZIP FILE SENT';
		}
	} catch (error) {
		status = error instanceof Error ? error.message : 'ZIP EXPORT FAILED';
	}
	busy = false;
}
function gesture(x, y) {
	if (Math.abs(y - controlRow()) > 1.5) return;
	if (Math.abs(x + 12) <= 6) void run('BLOB');
	if (Math.abs(x) <= 6) void run('SAVE');
	if (Math.abs(x - 12) <= 6) void run('SVG');
}
t.mousePressed(({ position }) => gesture(position.x, position.y));
t.touchStarted(({ touch }) => gesture(touch.x, touch.y));
labelLayer.draw(() => {
	t.clear();
	drawLabel([
		['EXPORTPLUGIN.ZIPSEQUENCE', [120, 240, 180]],
		['CONCEPT: ZIP FRAME SEQUENCE', [140, 210, 255]],
		['PNG and multi-layer SVG frames.', [140, 160, 190]],
		[`STATUS: ${status.slice(0, 32)}`, [140, 255, 200]],
	]);
});
t.windowResized(() => {
	t.resizeCanvas(window.innerWidth, window.innerHeight);
	const nextSize = window.innerWidth < 700 ? 8 : 16;
	t.fontSize(nextSize);
	for (const layer of t.layers.all) layer.fontSize(nextSize);
});
