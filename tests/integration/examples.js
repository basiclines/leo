const assert = require('assert')
const path = require('path')
const { JSDOM, VirtualConsole } = require('jsdom')

async function load(name) {
	const errors = []
	const virtualConsole = new VirtualConsole()
	virtualConsole.on('jsdomError', error => errors.push(error))
	const dom = await JSDOM.fromFile(path.resolve(__dirname, `../../examples/${name}/index.html`), {
		runScripts: 'dangerously',
		resources: 'usable',
		virtualConsole
	})
	await new Promise((resolve, reject) => {
		const timeout = setTimeout(() => {
			dom.window.close()
			reject(new Error(`Example "${name}" did not finish loading`))
		}, 5000)
		dom.window.addEventListener('load', () => {
			clearTimeout(timeout)
			resolve()
		}, { once: true })
	})
	if (errors.length) {
		dom.window.close()
		throw errors[0]
	}
	return dom
}

async function sharedState() {
	const counters = await load('shared-state')
	try {
		const document = counters.window.document
		const [first, second] = document.querySelectorAll('shared-counter')
		first.querySelector('button').click()
		assert.strictEqual(first.querySelector('p').textContent, 'Count: 1')
		assert.strictEqual(second.querySelector('p').textContent, 'Count: 1')
		first.remove()
		second.querySelector('button').click()
		document.body.appendChild(first)
		assert.strictEqual(first.querySelector('p').textContent, 'Count: 2')
		assert.strictEqual(second.querySelector('p').textContent, 'Count: 2')
	} finally {
		counters.window.close()
	}

}

async function keyedList() {
	const people = await load('keyed-list')
	try {
		const document = people.window.document
		const element = document.querySelector('people-list')
		const input = element.querySelector('li input')
		input.value = 'Ada draft'
		element.querySelector('button').click()
		assert.strictEqual(element.querySelectorAll('li input')[2], input)
		assert.strictEqual(input.value, 'Ada draft')
		const search = element.querySelector('input[type=search]')
		search.value = 'grace'
		search.dispatchEvent(new people.window.Event('input', { bubbles: true }))
		assert.strictEqual(element.querySelectorAll('li').length, 1)
		assert.strictEqual(element.querySelector('li label').firstChild.textContent.trim(), 'Grace Hopper')
		assert.strictEqual(element.querySelector('[aria-live]').textContent, '1 matching people')
	} finally {
		people.window.close()
	}
}

async function playfulApp() {
	const arcade = await load('playful-app')
	try {
		const document = arcade.window.document
		const score = document.querySelector('sky-score')
		const controls = document.querySelector('sky-controls')
		assert.ok(score.querySelector('[role="status"][aria-label="Stars collected"]'))
		controls.querySelector('button').click()
		assert.strictEqual(score.querySelector('[aria-label="Stars collected"]').textContent, '3 stars')
		assert.strictEqual(score.textContent.includes('1 comet caught'), true)
		controls.querySelectorAll('button')[1].click()
		assert.strictEqual(score.querySelector('[aria-label="Stars collected"]').textContent, '0 stars')
		assert.strictEqual(score.textContent.includes('ready for another round'), true)
	} finally {
		arcade.window.close()
	}
}

async function wait(milliseconds) {
	await new Promise(resolve => setTimeout(resolve, milliseconds))
}

async function asyncDataConsole() {
	const app = await load('async-data-console')
	try {
		const document = app.window.document
		const dashboard = document.querySelector('operations-directory')
		const status = () => dashboard.querySelector('.status')
		const click = name => {
			const button = Array.from(dashboard.querySelectorAll('button'))
				.find(candidate => candidate.textContent === name)
			assert.ok(button, `Expected button "${name}"`)
			button.click()
		}

		assert.match(status().textContent, /Ready to load 120/)
		click('Load scheduled snapshot')
		click('Load newest snapshot')
		await wait(260)
		assert.match(status().textContent, /Newest snapshot loaded: 120 records/)
		assert.strictEqual(dashboard.querySelectorAll('tbody tr').length, 120)
		assert.strictEqual(dashboard.querySelector('tbody tr').children[6].textContent, 'newest')

		const region = dashboard.querySelector('select')
		region.value = 'North'
		region.dispatchEvent(new app.window.Event('change', { bubbles: true }))
		assert.ok(dashboard.querySelectorAll('tbody tr').length > 0)
		assert.ok(Array.from(dashboard.querySelectorAll('tbody tr')).every(row => row.children[1].textContent === 'North'))
		const search = dashboard.querySelector('input[type="search"]')
		search.value = 'CASE-00'
		search.dispatchEvent(new app.window.Event('input', { bubbles: true }))
		assert.ok(dashboard.querySelectorAll('tbody tr').length < 30)
		const sort = dashboard.querySelectorAll('select')[1]
		sort.value = 'tasks'
		sort.dispatchEvent(new app.window.Event('change', { bubbles: true }))
		const taskCounts = Array.from(dashboard.querySelectorAll('tbody tr'))
			.map(row => Number(row.children[5].textContent))
		assert.ok(taskCounts.every((value, index) => !index || taskCounts[index - 1] >= value))

		const failure = dashboard.querySelector('input[type="checkbox"]')
		failure.checked = true
		failure.dispatchEvent(new app.window.Event('change', { bubbles: true }))
		click('Load newest snapshot')
		await wait(40)
		assert.strictEqual(status().getAttribute('role'), 'alert')
		assert.match(status().textContent, /Could not load/)
		click('Retry load')
		await wait(60)
		assert.match(status().textContent, /Scheduled snapshot loaded: 120 records/)

		click('Load scheduled snapshot')
		click('Cancel load')
		assert.match(status().textContent, /Loading cancelled/)
		await wait(240)
		assert.match(status().textContent, /Loading cancelled/)
	} finally {
		app.window.close()
	}
}

async function main() {
	const selected = process.argv[2]
	const names = ['shared-state', 'keyed-list', 'playful-app', 'async-data-console']
	assert.ok(!selected || names.includes(selected), 'Unknown example test')
	if (!selected || selected === 'shared-state') await sharedState()
	if (!selected || selected === 'keyed-list') await keyedList()
	if (!selected || selected === 'playful-app') await playfulApp()
	if (!selected || selected === 'async-data-console') await asyncDataConsole()
	console.log('Built examples passed.')
}

main().catch(error => {
	console.error(error)
	process.exitCode = 1
})
