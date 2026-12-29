import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json' with { type: 'json' };

describe('Package manifest entrypoints', () => {
	it('keeps package root export declarations aligned with legacy and CDN entry fields', () => {
		expect(packageJson.exports['.']).toMatchObject({
			types: packageJson.types,
			default: packageJson.module,
		});
		expect(packageJson.main).toBe(packageJson.exports['.'].default);
		expect(packageJson.jsdelivr).toBe(packageJson.exports['.'].unpkg);
		expect(packageJson.jsdelivr).toBe('./dist/textmode.export.umd.js');
	});
});
