// @vitest-environment jsdom

import type { Textmodifier } from 'textmode.js';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { FrameSequenceDriver, type FrameSequenceError, type PostDrawSubscription } from '../base/index.js';

type PostDrawHook = Parameters<PostDrawSubscription>[0];

interface FakeTextmodifier extends Partial<Textmodifier> {
	canvas: HTMLCanvasElement;
	frameCount: number;
	millis: number;
	secs: number;
	looping: boolean;
	noLoop: Mock<() => void>;
	loop: Mock<() => void>;
	redraw: Mock<(frames?: number) => void>;
	isLooping: Mock<() => boolean>;
	deltaTime: Mock<() => number>;
	frameRate: Mock<(fps?: number) => number | void>;
	resizeCanvas: Mock<(width: number, height: number) => void>;
}

function createCanvas(width = 800, height = 600): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	canvas.style.width = '100%';
	canvas.style.height = 'auto';
	return canvas;
}

function createHarness({ autoPostDraw = true }: { autoPostDraw?: boolean } = {}) {
	const sourceCanvas = createCanvas();
	let postDrawHook: PostDrawHook | undefined;

	const textmodifier: FakeTextmodifier = {
		canvas: sourceCanvas,
		frameCount: 7,
		millis: 1234,
		secs: 1.234,
		looping: true,
		noLoop: vi.fn(function (this: FakeTextmodifier) {
			this.looping = false;
		}),
		loop: vi.fn(function (this: FakeTextmodifier) {
			this.looping = true;
		}),
		redraw: vi.fn(function (this: FakeTextmodifier) {
			if (autoPostDraw) {
				postDrawHook?.();
			}
		}),
		isLooping: vi.fn(function (this: FakeTextmodifier) {
			return this.looping;
		}),
		deltaTime: vi.fn(() => 12),
		frameRate: vi.fn((fps?: number) => (fps === undefined ? 83 : undefined)),
		resizeCanvas: vi.fn(),
	};

	const registerPostDrawHook: PostDrawSubscription = (callback) => {
		postDrawHook = callback;
		return () => {
			if (postDrawHook === callback) {
				postDrawHook = undefined;
			}
		};
	};

	return { sourceCanvas, textmodifier, registerPostDrawHook };
}

function asTextmodifier(textmodifier: FakeTextmodifier): Textmodifier {
	return textmodifier as unknown as Textmodifier;
}

describe('FrameSequenceDriver', () => {
	const context = {
		clearRect: vi.fn(),
		drawImage: vi.fn(),
		imageSmoothingEnabled: true,
	};
	let getContextSpy: { mockRestore(): void };

	beforeEach(() => {
		context.clearRect.mockClear();
		context.drawImage.mockClear();
		context.imageSmoothingEnabled = true;
		getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((type) => {
			return type === '2d' ? (context as unknown as CanvasRenderingContext2D) : null;
		});
	});

	afterEach(() => {
		vi.useRealTimers();
		getContextSpy.mockRestore();
	});

	it('renders synthetic frames into a staging canvas without mutating the visible canvas', async () => {
		const { sourceCanvas, textmodifier, registerPostDrawHook } = createHarness();
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});
		const frames: Array<{ frameIndex: number; frameCount: number; millis: number; secs: number }> = [];

		await driver.$render({
			frameCount: 2,
			frameRate: 60,
			onFrame: async ({ frameIndex, canvas }) => {
				frames.push({
					frameIndex,
					frameCount: textmodifier.frameCount,
					millis: textmodifier.millis,
					secs: textmodifier.secs,
				});
				expect(canvas).toBe(driver.canvas);
				expect(canvas.width).toBe(320);
				expect(canvas.height).toBe(240);
				expect(textmodifier.deltaTime()).toBeCloseTo(1000 / 60);
				expect(textmodifier.frameRate()).toBe(60);
			},
		});

		expect(frames).toEqual([
			{ frameIndex: 0, frameCount: 8, millis: 0, secs: 0 },
			{ frameIndex: 1, frameCount: 9, millis: 16.667, secs: 0.016667 },
		]);
		expect(context.drawImage).toHaveBeenCalledTimes(2);
		expect(sourceCanvas.width).toBe(800);
		expect(sourceCanvas.height).toBe(600);
		expect(sourceCanvas.style.width).toBe('100%');
		expect(sourceCanvas.style.height).toBe('auto');
	});

	it('uses the live canvas without copying when no staging surface is requested', async () => {
		const { sourceCanvas, textmodifier, registerPostDrawHook } = createHarness();
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook);
		const onFrame = vi.fn();

		await driver.$render({ frameCount: 1, frameRate: 60, onFrame });

		expect(driver.canvas).toBe(sourceCanvas);
		expect(onFrame).toHaveBeenCalledWith({ frameIndex: 0, canvas: sourceCanvas });
		expect(context.drawImage).not.toHaveBeenCalled();
	});

	it('restores loop state, timing, and shadowed methods after success', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		const originalDeltaTime = textmodifier.deltaTime;
		const originalFrameRate = textmodifier.frameRate;
		const originalResizeCanvas = textmodifier.resizeCanvas;

		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});
		await driver.$render({ frameCount: 1, frameRate: 30, onFrame: () => undefined });

		expect(textmodifier.loop).toHaveBeenCalledTimes(1);
		expect(textmodifier.frameCount).toBe(7);
		expect(textmodifier.millis).toBe(1234);
		expect(textmodifier.secs).toBe(1.234);
		expect(textmodifier.deltaTime).toBe(originalDeltaTime);
		expect(textmodifier.frameRate).toBe(originalFrameRate);
		expect(textmodifier.resizeCanvas).toBe(originalResizeCanvas);
	});

	it('preserves fractional frame rates and exposes one center-based interval schedule', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});
		const prepareFrame = vi.fn();

		await driver.$render({
			frameCount: 2,
			frameRate: 30000 / 1001,
			prepareFrame,
			onFrame: () => undefined,
		});

		expect(prepareFrame).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				frameRate: 30000 / 1001,
				startSeconds: 0,
				centerSeconds: 0.016683,
				endSeconds: 0.033367,
			})
		);
		expect(prepareFrame).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({ startSeconds: 0.033367, centerSeconds: 0.05005, endSeconds: 0.066733 })
		);
		expect(textmodifier.frameRate).toBeDefined();
	});

	it('restores state after abort and reports a typed error', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		const controller = new AbortController();
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});

		await expect(
			driver.$render({
				frameCount: 2,
				frameRate: 60,
				signal: controller.signal,
				onFrame: () => {
					controller.abort();
				},
			})
		).rejects.toMatchObject({
			code: 'FRAME_SEQUENCE_ABORTED',
		} satisfies Partial<FrameSequenceError>);

		expect(textmodifier.frameCount).toBe(7);
		expect(textmodifier.millis).toBe(1234);
		expect(textmodifier.looping).toBe(true);
	});

	it('restores descriptors and loop state after prepareFrame rejects', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		const frameCountDescriptor = Object.getOwnPropertyDescriptor(textmodifier, 'frameCount');
		const failure = new Error('media seek failed');
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook);

		await expect(
			driver.$render({
				frameCount: 1,
				frameRate: 60,
				prepareFrame: async () => {
					throw failure;
				},
				onFrame: () => undefined,
			})
		).rejects.toBe(failure);

		expect(Object.getOwnPropertyDescriptor(textmodifier, 'frameCount')).toEqual(frameCountDescriptor);
		expect(textmodifier.frameCount).toBe(7);
		expect(textmodifier.millis).toBe(1234);
		expect(textmodifier.looping).toBe(true);
	});

	it('restores state even when post-draw unsubscription throws', async () => {
		const { textmodifier } = createHarness();
		let hook: PostDrawHook | undefined;
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), (callback) => {
			hook = callback;
			textmodifier.redraw.mockImplementation(() => hook?.());
			return () => {
				throw new Error('unsubscribe failed');
			};
		});

		await driver.$render({ frameCount: 1, frameRate: 60, onFrame: () => undefined });
		expect(textmodifier.frameCount).toBe(7);
		expect(textmodifier.millis).toBe(1234);
		expect(textmodifier.looping).toBe(true);
	});

	it('ignores resizeCanvas calls during export and restores the original method', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		const originalResizeCanvas = textmodifier.resizeCanvas;
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});

		await driver.$render({
			frameCount: 1,
			frameRate: 60,
			onFrame: () => {
				textmodifier.resizeCanvas(1, 1);
			},
		});

		expect(originalResizeCanvas).not.toHaveBeenCalled();
		textmodifier.resizeCanvas(2, 2);
		expect(originalResizeCanvas).toHaveBeenCalledWith(2, 2);
	});

	it('keeps a previously paused sketch paused after export', async () => {
		const { textmodifier, registerPostDrawHook } = createHarness();
		textmodifier.looping = false;
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});

		await driver.$render({ frameCount: 1, frameRate: 60, onFrame: () => undefined });

		expect(textmodifier.noLoop).toHaveBeenCalledTimes(2);
		expect(textmodifier.loop).not.toHaveBeenCalled();
		expect(textmodifier.looping).toBe(false);
	});

	it('times out a missing post-draw frame and restores textmodifier state', async () => {
		vi.useFakeTimers();
		const { textmodifier, registerPostDrawHook } = createHarness({ autoPostDraw: false });
		const driver = new FrameSequenceDriver(asTextmodifier(textmodifier), registerPostDrawHook, {
			width: 320,
			height: 240,
		});

		const renderPromise = driver.$render({ frameCount: 1, frameRate: 60, onFrame: () => undefined });
		const expectation = expect(renderPromise).rejects.toMatchObject({
			code: 'FRAME_SEQUENCE_TIMEOUT',
		});
		await Promise.resolve();
		await vi.advanceTimersByTimeAsync(30_000);

		await expectation;
		expect(textmodifier.frameCount).toBe(7);
		expect(textmodifier.millis).toBe(1234);
		expect(textmodifier.looping).toBe(true);
	});
});
