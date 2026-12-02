const { expect, test } = require('@playwright/test')

test('handles local async data, recovery, cancellation, and stale responses', async ({ page }) => {
	test.setTimeout(10000)
	const pageErrors = []
	const consoleErrors = []
	const failedRequests = []
	const badResponses = []
	page.on('pageerror', error => pageErrors.push(error.message))
	page.on('console', message => {
		if (message.type() === 'error') consoleErrors.push(message.text())
	})
	page.on('requestfailed', request => failedRequests.push(request.url()))
	page.on('response', response => {
		if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`)
	})

	await page.goto('/async-data-console')
	await expect(page).toHaveTitle('Operations directory — LEO example')
	await expect(page.getByRole('status')).toContainText('Ready to load 120')

	await page.getByRole('button', { name: 'Load scheduled snapshot' }).click()
	await page.getByRole('button', { name: 'Load newest snapshot' }).click()
	await expect(page.getByRole('status')).toContainText('Newest snapshot loaded: 120 records')
	await expect(page.locator('tbody tr')).toHaveCount(120)
	await expect(page.locator('tbody tr').first().locator('td').nth(5)).toHaveText('newest')
	await expect(page.getByRole('searchbox', { name: 'Search records' })).toBeVisible()
	await expect(page.getByLabel('Region')).toBeVisible()
	await expect(page.getByLabel('Sort records')).toBeVisible()

	await page.getByLabel('Region').selectOption('North')
	await expect(page.locator('tbody tr')).toHaveCount(30)
	await page.getByRole('searchbox', { name: 'Search records' }).fill('CASE-00')
	await expect(page.locator('tbody tr')).toHaveCount(3)
	await page.getByLabel('Sort records').selectOption('tasks')
	const taskCounts = await page.locator('tbody tr td:nth-child(6)').allTextContents()
	expect(taskCounts.map(Number)).toEqual(taskCounts.map(Number).slice().sort((a, b) => b - a))
	await page.getByRole('button', { name: 'Select CASE-001' }).click()
	await expect(page.getByText('Selected CASE-001:')).toBeVisible()

	await page.getByLabel('Simulate next request failure').check()
	await page.getByRole('button', { name: 'Load newest snapshot' }).click()
	await expect(page.getByRole('alert')).toContainText('Could not load')
	await page.getByRole('button', { name: 'Retry load' }).click()
	await expect(page.getByRole('status')).toContainText('Scheduled snapshot loaded: 120 records')

	await page.getByRole('button', { name: 'Load scheduled snapshot' }).click()
	await page.getByRole('button', { name: 'Cancel load' }).click()
	await expect(page.getByRole('status')).toContainText('Loading cancelled')

	await page.getByRole('button', { name: 'Load scheduled snapshot' }).click()
	await page.getByRole('button', { name: 'Load newest snapshot' }).click()
	await expect(page.getByRole('status')).toContainText('Newest snapshot loaded: 120 records')
	await page.waitForTimeout(250)
	await expect(page.getByRole('status')).toContainText('Newest snapshot loaded: 120 records')
	await expect(page.locator('tbody tr').first().locator('td').nth(5)).toHaveText('newest')

	expect(pageErrors).toEqual([])
	expect(consoleErrors).toEqual([])
	expect(failedRequests).toEqual([])
	expect(badResponses).toEqual([])
})
