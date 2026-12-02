const { expect, test } = require('@playwright/test')

test('preserves keyed input identity and focus through reorder', async ({ page }) => {
	const pageErrors = []
	const consoleErrors = []
	const failedRequests = []
	const badResponses = []

	page.on('pageerror', error => pageErrors.push(error.message))
	page.on('console', message => {
		if (message.type() === 'error') consoleErrors.push(message.text())
	})
	page.on('requestfailed', request => {
		failedRequests.push(`${request.method()} ${request.url()}: ${request.failure().errorText}`)
	})
	page.on('response', response => {
		if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`)
	})

	await page.goto('/keyed-list')
	await expect(page).toHaveTitle('LEO: keyed lists')

	const items = page.locator('people-list li')
	const names = async () => (await items.locator('label').allTextContents()).map(name => name.trim())
	const reverse = page.getByRole('button', { name: 'Reverse order' })
	const adaNote = page.getByRole('textbox', { name: 'Note for Ada Lovelace' })

	await expect(page.getByRole('searchbox', { name: 'Search names' })).toHaveCount(1)
	await expect(reverse).toBeVisible()
	await expect(items).toHaveCount(3)
	for (const name of ['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson']) {
		await expect(page.getByRole('textbox', { name: `Note for ${name}` })).toHaveCount(1)
	}
	expect(await names()).toEqual(['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson'])

	const originalInput = await adaNote.elementHandle()
	await adaNote.fill('Ada draft')
	await expect(adaNote).toBeFocused()
	await reverse.evaluate(button => button.click())

	expect(await names()).toEqual(['Katherine Johnson', 'Grace Hopper', 'Ada Lovelace'])
	await expect(adaNote).toHaveValue('Ada draft')
	await expect(adaNote).toBeFocused()
	expect(await items.nth(2).locator('input').evaluate((input, original) => input === original, originalInput)).toBe(true)
	await expect(page.locator('[aria-live="polite"]')).toHaveText('3 matching people')

	await reverse.focus()
	await reverse.press('Enter')
	expect(await names()).toEqual(['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson'])

	await page.getByRole('searchbox', { name: 'Search names' }).fill('grace')
	await expect(items).toHaveCount(1)
	await expect(page.locator('[aria-live="polite"]')).toHaveText('1 matching people')
	await expect(page.getByRole('textbox', { name: 'Note for Grace Hopper' })).toHaveCount(1)

	expect(pageErrors).toEqual([])
	expect(consoleErrors).toEqual([])
	expect(failedRequests).toEqual([])
	expect(badResponses).toEqual([])
})
