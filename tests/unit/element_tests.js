import assert from 'assert'

global.HTMLElement = class {}
global.customElements = { define() {} }

const Module = require('module')
const originalLoad = Module._load
let LEOElement
try {
	Module._load = function(request, parent, isMain) {
		if (request.includes('@webcomponents/custom-elements')) return {}
		return originalLoad.call(this, request, parent, isMain)
	}
	LEOElement = require('../../src/element').default
} finally {
	Module._load = originalLoad
}

describe('LEOElement', function() {

	describe('.bind()', function() {
		it('binds onBlur to blur and not change', function() {
			let listeners = {}
			let blurEvents = 0
			let element = Object.create(LEOElement.prototype)
			element.onChange = function() {}
			element.onBlur = function() { blurEvents++ }
			element.addEventListener = function(event, handler) {
				listeners[event] = handler
			}

			element.bind()
			listeners.change()
			assert.equal(blurEvents, 0)

			listeners.blur()
			assert.equal(blurEvents, 1)
		})
	})

	describe('lifecycle callbacks', function() {
		it('runs connection hooks in order and marks the element as mounted', function() {
			let calls = []
			let element = Object.create(LEOElement.prototype)
			element.attributes = []
			element.beforeMount = function() { calls.push('beforeMount') }
			element.render = function() {
				calls.push('render')
				return 'initial content'
			}
			element.renderStrategy = function(content) {
				assert.equal(content, 'initial content')
				calls.push('renderStrategy')
			}
			element.bind = function() { calls.push('bind') }
			element.mount = function() { calls.push('mount') }

			element.connectedCallback()

			assert.deepEqual(calls, ['beforeMount', 'render', 'renderStrategy', 'bind', 'mount'])
			assert.equal(element.isMounted, true)
		})

		it('removes attrs and data listeners and resets mounted state on disconnect', function() {
			let dismounted = false
			let element = Object.create(LEOElement.prototype)
			element.attributes = []
			element.render = function() { return '' }
			element.renderStrategy = function() {}
			element.dismount = function() { dismounted = true }
			element.connectedCallback()
			let attrs = element.attrs
			let data = element.data

			assert.equal(attrs.listeners.length, 1)
			assert.equal(data.listeners.length, 1)

			element.disconnectedCallback()

			assert.deepEqual(attrs.listeners, [])
			assert.deepEqual(data.listeners, [])
			assert.equal(dismounted, true)
			assert.equal(element.isMounted, false)
		})
	})

	describe('.find()', function() {
		it('returns the matching descendant element', function() {
			let matchingDescendant = {}
			let element = Object.create(LEOElement.prototype)
			element.querySelector = function(selector) {
				assert.equal(selector, '.target')
				return matchingDescendant
			}

			assert.equal(element.find('.target'), matchingDescendant)
		})
	})

	describe('.findAll()', function() {
		it('returns all matching descendant elements', function() {
			let matchingDescendants = [{}, {}]
			let element = Object.create(LEOElement.prototype)
			element.querySelectorAll = function(selector) {
				assert.equal(selector, '.target')
				return matchingDescendants
			}

			assert.equal(element.findAll('.target'), matchingDescendants)
		})
	})

})
