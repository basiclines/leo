const { defineConfig } = require('@playwright/test')

module.exports = defineConfig({
	testDir: __dirname,
	testMatch: '**/*.spec.js',
	workers: 1,
	use: {
		baseURL: 'http://127.0.0.1:4173',
		headless: true
	},
	projects: [{
		name: 'chromium',
		use: { browserName: 'chromium' }
	}],
	webServer: {
		command: 'node serve-keyed-list.js',
		url: 'http://127.0.0.1:4173/keyed-list',
		reuseExistingServer: false
	}
})
