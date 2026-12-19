import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests/browser',
	testMatch: '**/*.spec.ts',
	outputDir: '/tmp/textmode.export.js-playwright-results',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: 'list',
	use: {
		baseURL: 'http://127.0.0.1:5174',
		viewport: { width: 800, height: 600 },
		trace: 'retain-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: {
				...devices['Desktop Chrome'],
				launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] },
			},
		},
		{ name: 'firefox', use: { ...devices['Desktop Firefox'] } },
		{ name: 'webkit', use: { ...devices['Desktop Safari'] } },
	],
	webServer: {
		command: 'npm run dev -- --strictPort',
		url: 'http://127.0.0.1:5174/tests/browser/fixtures/multi-layer-svg.html',
		reuseExistingServer: !process.env.CI,
		timeout: 30_000,
	},
});
