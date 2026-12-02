const { expect, test } = require('@playwright/test')

test('shares playful state across panels and supports keyboard actions', async ({ page }) => {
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

	await page.goto('/playful-app')
	await expect(page).toHaveTitle('Moonlight Arcade — LEO example')
	const score = page.getByRole('status', { name: 'Stars collected' })
	const catchComet = page.getByRole('button', { name: 'Catch a comet' })
	await expect(score).toHaveText('0 stars')
	await catchComet.focus()
	await expect(catchComet).toBeFocused()
	await catchComet.press('Enter')
	await expect(score).toHaveText('3 stars')
	await expect(page.getByText('1 comet caught')).toBeVisible()
	await page.getByRole('button', { name: 'Reset the sky' }).click()
	await expect(score).toHaveText('0 stars')
	await expect(page.getByText('The sky is ready for another round.')).toBeVisible()

	expect(pageErrors).toEqual([])
	expect(consoleErrors).toEqual([])
	expect(failedRequests).toEqual([])
	expect(badResponses).toEqual([])
})
