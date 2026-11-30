import assert from 'assert'

global.HTMLElement = class {}
global.customElements = { define() {} }

const Module = require('module')
const originalLoad = Module._load
let LEOElement, LEOObject
try {
	Module._load = function(request, parent, isMain) {
		if (request.includes('@webcomponents/custom-elements')) return {}
		return originalLoad.call(this, request, parent, isMain)
	}
	LEOElement = require('../../src/element').default
	LEOObject = require('../../src/object').default
} finally {
	Module._load = originalLoad
}

describe('LEOElement', function() {

	describe('.renderStrategy()', function() {
		let withDocument = function(document, callback) {
			let originalDocument = global.document
			global.document = document
			try {
				callback()
			} finally {
				if (typeof originalDocument === 'undefined') {
					delete global.document
				} else {
					global.document = originalDocument
				}
			}
		}

		let createElement = function(children) {
			let element = Object.create(LEOElement.prototype)
			element.childNodes = children.slice()
			Object.defineProperty(element, 'firstChild', {
				get() { return element.childNodes[0] || null }
			})
			element.removeChild = function(child) {
				assert.equal(element.childNodes[0], child)
				element.childNodes.shift()
			}
			element.appendChild = function(fragment) {
				element.childNodes.push(...fragment.childNodes)
			}
			return element
		}

		it('replaces existing children with parsed markup', function() {
			let existingChild = {}
			let parsedChild = {}
			let fragment = { childNodes: [parsedChild] }
			let markup = '<span>new content</span>'
			let selectedNode, parsedMarkup
			let element = createElement([existingChild])
			let range = {
				selectNode(node) { selectedNode = node },
				createContextualFragment(content) {
					parsedMarkup = content
					return fragment
				}
			}

			withDocument({ createRange() { return range } }, function() {
				element.renderStrategy(markup)
			})

			assert.equal(selectedNode, element)
			assert.equal(parsedMarkup, markup)
			assert.deepEqual(element.childNodes, [parsedChild])
		})

		it('leaves existing children unchanged when content is undefined', function() {
			let existingChild = {}
			let element = createElement([existingChild])

			withDocument({ createRange() { assert.fail('should not create a range') } }, function() {
				element.renderStrategy()
			})

			assert.deepEqual(element.childNodes, [existingChild])
		})
	})

	describe('.bind()', function() {
		it('binds remaining handlers to their events and keeps change separate', function() {
			let bindings = [
				['onScroll', 'scroll'],
				['onClick', 'click'],
				['onMouseOver', 'mouseover'],
				['onMouseOut', 'mouseout'],
				['onMouseEnter', 'mouseenter'],
				['onMouseLeave', 'mouseleave'],
				['onFocus', 'focus'],
				['onBlur', 'blur']
			]
			let listeners = {}
			let calls = {}
			let changeCalls = 0
			let element = Object.create(LEOElement.prototype)
			element.onChange = function() { changeCalls++ }
			bindings.forEach(function([handler]) {
				element[handler] = function() { calls[handler] = (calls[handler] || 0) + 1 }
			})
			element.addEventListener = function(event, handler) {
				listeners[event] = handler
			}

			element.bind()

			assert.strictEqual(listeners.change, element.onChange)
			listeners.change()
			assert.equal(changeCalls, 1)
			assert.deepEqual(calls, {})

			bindings.forEach(function([handler, event]) {
				assert.strictEqual(listeners[event], element[handler])
				listeners[event]()
				assert.equal(calls[handler], 1)
			})
		})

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

		it('binds onKeydown to keydown and not change', function() {
			let listeners = {}
			let keydownEvents = 0
			let element = Object.create(LEOElement.prototype)
			element.onChange = function() {}
			element.onKeydown = function() { keydownEvents++ }
			element.addEventListener = function(event, handler) {
				listeners[event] = handler
			}

			element.bind()

			assert.equal(listeners.change, element.onChange)
			listeners.keydown()
			assert.equal(keydownEvents, 1)
		})

		it('binds onKeyup to keyup and not change', function() {
			let listeners = {}
			let keyupEvents = 0
			let element = Object.create(LEOElement.prototype)
			element.onChange = function() {}
			element.onKeyup = function() { keyupEvents++ }
			element.addEventListener = function(event, handler) {
				listeners[event] = handler
			}

			element.bind()
			listeners.change()
			assert.equal(keyupEvents, 0)

			listeners.keyup()
			assert.equal(keyupEvents, 1)
		})
	})

	describe('.explodeAttributes()', function() {
		it('returns all DOM attribute names and values', function() {
			let element = Object.create(LEOElement.prototype)
			element.attributes = [
				{ name: 'title', value: 'A title' },
				{ name: 'data-mode', value: 'expanded' },
				{ name: 'data-empty', value: '' },
				{ name: 'aria-label', value: '  ' }
			]

			assert.deepEqual(element.explodeAttributes(), {
				title: 'A title',
				'data-mode': 'expanded',
				'data-empty': '',
				'aria-label': '  '
			})
		})

		it('returns an empty object when there are no DOM attributes', function() {
			let element = Object.create(LEOElement.prototype)
			element.attributes = []

			assert.deepEqual(element.explodeAttributes(), {})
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

		it('initializes attrs from existing DOM attributes', function() {
			let element = Object.create(LEOElement.prototype)
			element.attributes = [
				{ name: 'title', value: 'Existing title' },
				{ name: 'data-mode', value: 'expanded' },
				{ name: 'data-empty', value: '' },
				{ name: 'aria-label', value: '  ' }
			]
			element.render = function() { return '' }
			element.renderStrategy = function() {}

			element.connectedCallback()

			assert.equal(element.attrs.title, 'Existing title')
			assert.equal(element.attrs['data-mode'], 'expanded')
			assert.equal(element.attrs['data-empty'], '')
			assert.equal(element.attrs['aria-label'], '  ')
		})

		it('initializes attrs as an empty object when there are no DOM attributes', function() {
			let element = Object.create(LEOElement.prototype)
			element.attributes = []
			element.render = function() { return '' }
			element.renderStrategy = function() {}

			element.connectedCallback()

			assert.deepEqual(element.attrs.attributes, {})
		})

		it('preserves data and resumes data change rendering after reconnect', function() {
			let rendered = []
			let element = Object.create(LEOElement.prototype)
			element.attributes = []
			element.render = function() { return this.data.message }
			element.renderStrategy = function(content) { rendered.push(content) }

			element.connectedCallback()
			element.data.message = 'preserved'
			let data = element.data

			element.disconnectedCallback()
			element.connectedCallback()

			assert.strictEqual(element.data, data)
			assert.equal(element.data.message, 'preserved')
			assert.equal(element.data.listeners.length, 1)

			element.data.message = 'updated'

			assert.deepEqual(rendered, [undefined, 'preserved', 'preserved', 'updated'])
			assert.equal(element.data.listeners.length, 1)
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

		it('removes bound event listeners on disconnect and rebinds once on reconnect', function() {
			let listeners = {}
			let clicks = 0
			let element = Object.create(LEOElement.prototype)
			element.attributes = []
			element.onClick = function() { clicks++ }
			element.addEventListener = function(event, handler) {
				if (!listeners[event]) listeners[event] = []
				listeners[event].push(handler)
			}
			element.removeEventListener = function(event, handler) {
				listeners[event] = listeners[event].filter(listener => listener !== handler)
			}
			element.render = function() { return '' }
			element.renderStrategy = function() {}

			element.connectedCallback()
			listeners.click[0]()
			assert.equal(clicks, 1)

			element.disconnectedCallback()
			assert.deepEqual(listeners.click, [])

			element.connectedCallback()
			assert.equal(listeners.click.length, 1)
			listeners.click[0]()
			assert.equal(clicks, 2)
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

	describe('.observeAttrsAndData()', function() {
		let createElement = function() {
			let element = Object.create(LEOElement.prototype)
			element.attrs = new LEOObject({})
			element.data = new LEOObject({})
			element.domAttributes = {}
			element.renderedContent = []
			element.setAttribute = function(property, value) {
				this.domAttributes[property] = value
			}
			element.removeAttribute = function(property) {
				delete this.domAttributes[property]
			}
			element.render = function() { return '<span>rendered</span>' }
			element.renderStrategy = function(content) {
				this.renderedContent.push(content)
			}
			return element
		}

		it('syncs accepted attribute changes and renders the content', function() {
			let element = createElement()
			element.observeAttrsAndData()

			element.attrs.title = 'updated'

			assert.equal(element.domAttributes.title, 'updated')
			assert.deepEqual(element.renderedContent, ['<span>rendered</span>'])
		})

		it('removes cleared attributes from a connected element', function() {
			let element = createElement()
			element.attributes = [{ name: 'title', value: 'existing' }]
			element.connectedCallback()
			element.domAttributes.title = 'existing'

			element.attrs.clear()

			assert.deepEqual(element.domAttributes, {})
			assert.deepEqual(element.renderedContent, [
				'<span>rendered</span>',
				'<span>rendered</span>'
			])
		})

		it('renders accepted data changes without changing element attributes', function() {
			let element = createElement()
			element.domAttributes.title = 'unchanged'
			element.observeAttrsAndData()

			element.data.message = 'updated'

			assert.deepEqual(element.domAttributes, { title: 'unchanged' })
			assert.deepEqual(element.renderedContent, ['<span>rendered</span>'])
		})

		it('passes the changed property and value to shouldRender for attribute updates', function() {
			let element = createElement()
			let received
			element.shouldRender = function(property, value) {
				received = [property, value]
				return true
			}
			element.observeAttrsAndData()

			element.attrs.title = 'updated'

			assert.deepEqual(received, ['title', 'updated'])
		})

		it('passes the changed property and value to shouldRender for data updates', function() {
			let element = createElement()
			let received
			element.shouldRender = function(property, value) {
				received = [property, value]
				return true
			}
			element.observeAttrsAndData()

			element.data.message = 'updated'

			assert.deepEqual(received, ['message', 'updated'])
		})

		it('suppresses rejected attribute updates and renders', function() {
			let element = createElement()
			element.shouldRender = function() { return false }
			element.observeAttrsAndData()

			element.attrs.title = 'rejected'

			assert.deepEqual(element.domAttributes, {})
			assert.deepEqual(element.renderedContent, [])
		})

		it('suppresses rejected data renders', function() {
			let element = createElement()
			element.domAttributes.title = 'unchanged'
			element.shouldRender = function() { return false }
			element.observeAttrsAndData()

			element.data.message = 'rejected'

			assert.deepEqual(element.domAttributes, { title: 'unchanged' })
			assert.deepEqual(element.renderedContent, [])
		})
	})

})
