import { describe, expect, it, vi } from 'vitest';
import type { Textmodifier } from 'textmode.js';
import { FrameSequenceDriver } from './FrameSequenceDriver';

interface SeenFrame {
	frameCount: number;
	millis: number;
	delta: number;
	fps: number | void;
}

// A minimal host double with the prototype accessors/methods the driver shadows,
// mirroring Textmodifier where timing accessors live on the prototype.
// `redraw` fires the registered post-draw hook synchronously, like a real frame.
function createHost() {
	let frameCountValue = 7;
	let millisValue = 700;
	let looping = true;
	let fpsValue = 60;
	let postDraw: (() => void) | undefined;
	const seen: SeenFrame[] = [];

	const resizeSpy = vi.fn(() => undefined);

	class Host {
		public canvas = document.createElement('canvas');

		public noLoop(): void {
			looping = false;
		}

		public loop(): void {
			looping = true;
		}

		public resizeCanvas(_width: number, _height: number): void {
			resizeSpy();
		}

		public redraw(): void {
			seen.push({
				frameCount: this.frameCount,
				millis: this.millis,
				delta: this.deltaTime(),
				fps: this.frameRate(),
			});
			postDraw?.();
		}

		public isLooping(): boolean {
			return looping;
		}

		public deltaTime(): number {
			return 16.7;
		}

		public frameRate(fps?: number): number | void {
			if (fps === undefined) return fpsValue;
			fpsValue = fps;
		}

		public get frameCount(): number {
			return frameCountValue;
		}

		public set frameCount(value: number) {
			frameCountValue = value;
		}

		public get millis(): number {
			return millisValue;
		}

		public set millis(value: number) {
			millisValue = value;
		}

		public get secs(): number {
			return millisValue / 1000;
		}

		public set secs(value: number) {
			millisValue = value * 1000;
		}
	}

	const host = new Host();
	const driver = new FrameSequenceDriver(host as unknown as Textmodifier, (callback) => {
		postDraw = callback;
		return () => {
			postDraw = undefined;
		};
	});

	return { host, driver, seen, resizeSpy, state: () => ({ frameCountValue, millisValue, looping, fpsValue }) };
}

describe('FrameSequenceDriver timing adapter', () => {
	it('shadows timing during export and restores prototype state afterwards', async () => {
		const { host, driver, seen, resizeSpy, state } = createHost();
		const originalResize = host.resizeCanvas;

		await driver._render({
			frameCount: 3,
			frameRate: 25,
			prepareFrame: ({ frameIndex }) => {
				if (frameIndex === 0) {
					host.resizeCanvas(100, 100);
				}
			},
			onFrame: async () => undefined,
		});

		// Synthetic timeline: original frameCount 7, frames at 25fps.
		expect(seen.map((entry) => entry.frameCount)).toEqual([8, 9, 10]);
		expect(seen.map((entry) => entry.millis)).toEqual([0, 40, 80]);
		expect(seen.map((entry) => entry.delta)).toEqual([40, 40, 40]);
		expect(seen.map((entry) => entry.fps)).toEqual([25, 25, 25]);
		// Resize requests during export are swallowed by the shadow.
		expect(resizeSpy).not.toHaveBeenCalled();

		// Own shadows are gone; prototype accessors and methods answer again.
		expect(Object.hasOwn(host, 'frameCount')).toBe(false);
		expect(Object.hasOwn(host, 'millis')).toBe(false);
		expect(Object.hasOwn(host, 'resizeCanvas')).toBe(false);
		expect(host.frameCount).toBe(7);
		expect(host.millis).toBe(700);
		expect(host.deltaTime()).toBeCloseTo(16.7);
		expect(host.resizeCanvas).toBe(originalResize);
		expect(state().looping).toBe(true);
	});

	it('restores timing state when frame capture throws', async () => {
		const { host, driver, state } = createHost();

		await expect(
			driver._render({
				frameCount: 2,
				frameRate: 25,
				onFrame: async () => {
					throw new Error('capture failed');
				},
			})
		).rejects.toThrow('capture failed');

		expect(Object.hasOwn(host, 'frameCount')).toBe(false);
		expect(Object.hasOwn(host, 'millis')).toBe(false);
		expect(host.frameCount).toBe(7);
		expect(host.millis).toBe(700);
		expect(state().looping).toBe(true);
	});

	it('restores timing state when aborted between frames', async () => {
		const { driver, host } = createHost();
		const controller = new AbortController();

		await expect(
			driver._render({
				frameCount: 3,
				frameRate: 25,
				signal: controller.signal,
				onFrame: async ({ frameIndex }) => {
					if (frameIndex === 0) {
						controller.abort();
					}
				},
			})
		).rejects.toThrow();

		expect(Object.hasOwn(host, 'frameCount')).toBe(false);
		expect(host.frameCount).toBe(7);
	});
});
