import { StrictMode, Suspense, act, createElement, startTransition } from 'react'
import { createRoot } from 'react-dom/client'
import Component from '../../experiments/react-zustand/component/component.jsx'
import fixtures from '../../experiments/react-zustand/component/fixtures.jsx'
import { LEOElement } from '../../experiments/react-zustand/component/index.js'
import Model from '../../experiments/react-zustand/component/model.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

function mount(element, { strict = false } = {}) {
	const container = document.createElement('div')
	document.body.appendChild(container)
	const root = createRoot(container)
	act(() => root.render(strict ? createElement(StrictMode, null, element) : element))
	return {
		container,
		rerender(next) {
			act(() => root.render(strict ? createElement(StrictMode, null, next) : next))
		},
		transition(next) {
			act(() => startTransition(() => root.render(strict ? createElement(StrictMode, null, next) : next)))
		},
		unmount() {
			act(() => root.unmount())
			container.remove()
		}
	}
}

describe('Component experiment facade', () => {
	it('exports the Component primitive through its legacy experiment alias', () => {
		expect(LEOElement).toBe(Component)
	})

	it('rejects invalid local state patches without changing state', () => {
		let instance
		class Counter extends Component {
			constructor(props) {
				super(props)
				instance = this
			}
			render() {
				return createElement('span', null, this.state.count || 0)
			}
		}
		const CounterView = Component.create(Counter)
		const view = mount(createElement(CounterView))

		expect(() => instance.setState(null)).toThrow(TypeError)
		expect(() => instance.setState([])).toThrow(TypeError)
		expect(instance.state).toEqual({})
		view.unmount()
	})

	it('renders with React and updates presentation-only state through setState', () => {
		class Counter extends Component {
			constructor(props) {
				super(props)
				this.state = { count: 0 }
			}
			render() {
				return createElement('button', { onClick: () => this.setState(state => ({ count: state.count + 1 })) }, this.state.count)
			}
		}
		const CounterView = Component.create(Counter)
		const view = mount(createElement(CounterView))

		expect(view.container.textContent).toBe('0')
		act(() => view.container.querySelector('button').click())
		expect(view.container.textContent).toBe('1')
		view.unmount()
	})

	it('subscribes to Zustand-backed model state and switches when the model changes', () => {
		class Counter extends Component {
			constructor(props) {
				super(props)
				this.model = props.model
			}
			render() {
				return createElement('span', null, this.model.count)
			}
		}
		const CounterView = Component.create(Counter)
		const first = new Model({ count: 0 })
		const second = new Model({ count: 10 })
		const view = mount(createElement(CounterView, { model: first }))

		act(() => first.setState({ count: 1 }))
		expect(view.container.textContent).toBe('1')
		view.rerender(createElement(CounterView, { model: second }))
		expect(view.container.textContent).toBe('10')
		act(() => first.setState({ count: 2 }))
		expect(view.container.textContent).toBe('10')
		act(() => second.setState({ count: 11 }))
		expect(view.container.textContent).toBe('11')
		view.unmount()
	})

	it('keeps committed handlers bound to their model when a transition suspends', () => {
		const pending = new Promise(() => {})
		function Suspend() {
			throw pending
		}
		class Counter extends Component {
			constructor(props) {
				super(props)
				this.model = props.model
			}
			render() {
				return createElement('div', null,
					createElement('button', {
						onClick: () => this.model.setState(state => ({ count: state.count + 1 }))
					}, this.model.count),
					this.props.suspend ? createElement(Suspend) : null)
			}
		}
		const CounterView = Component.create(Counter)
		const first = new Model({ count: 0 })
		const second = new Model({ count: 10 })
		const initial = createElement(Suspense, { fallback: 'pending' },
			createElement(CounterView, { model: first }))
		const view = mount(initial)

		view.transition(createElement(Suspense, { fallback: 'pending' },
			createElement(CounterView, { model: second, suspend: true })))
		expect(view.container.textContent).toBe('0')
		act(() => view.container.querySelector('button').click())
		expect(first.count).toBe(1)
		expect(second.count).toBe(10)
		view.unmount()
	})

	it('runs setup and layout effects with cleanup under Strict Mode replay', () => {
		const events = []
		class Lifecycle extends Component {
			setup() {
				events.push('setup')
				return () => events.push('cleanup')
			}
			layout() {
				events.push('layout')
				return () => events.push('layout-cleanup')
			}
			render() {
				return createElement('span', null, 'ready')
			}
		}
		const LifecycleView = Component.create(Lifecycle)
		const view = mount(createElement(LifecycleView), { strict: true })

		expect(events).toEqual(['layout', 'setup', 'layout-cleanup', 'cleanup', 'layout', 'setup'])
		view.unmount()
		expect(events.slice(-2)).toEqual(['layout-cleanup', 'cleanup'])
	})

	it('keeps init repeatable and effects commit-bound when render is replayed and abandoned', () => {
		const pending = new Promise(() => {})
		let initCalls = 0
		let setups = 0
		let cleanups = 0
		let layouts = 0
		let layoutCleanups = 0
		function Suspend() {
			throw pending
		}
		class Lifecycle extends Component {
			init() {
				initCalls++
			}
			setup() {
				setups++
				return () => cleanups++
			}
			layout() {
				layouts++
				return () => layoutCleanups++
			}
			render() {
				return this.props.suspend
					? createElement(Suspend)
					: createElement('span', null, 'ready')
			}
		}
		const LifecycleView = Component.create(Lifecycle)
		const view = mount(createElement(Suspense, { fallback: 'pending' },
			createElement(LifecycleView, { suspend: true })), { strict: true })

		expect(view.container.textContent).toBe('pending')
		expect(initCalls).toBeGreaterThan(1)
		expect([setups, cleanups, layouts, layoutCleanups]).toEqual([0, 0, 0, 0])

		view.rerender(createElement(Suspense, { fallback: 'pending' },
			createElement(LifecycleView, { suspend: false })))
		expect(view.container.textContent).toBe('ready')
		expect(setups - cleanups).toBe(1)
		expect(layouts - layoutCleanups).toBe(1)

		view.unmount()
		expect(setups).toBe(cleanups)
		expect(layouts).toBe(layoutCleanups)
	})

	it('routes synchronous loader throws through error state and retry', async () => {
		const failures = [
			() => { throw new Error('unavailable') },
			() => Promise.reject(new Error('unavailable'))
		]
		const errorStates = []

		for (const fail of failures) {
			let calls = 0
			const load = () => {
				calls++
				if (calls === 1) return fail()
				return Promise.resolve('loaded')
			}
			const view = mount(createElement(fixtures.async.Root, { id: 'item', load }))

			await act(async () => {
				await Promise.resolve()
				await Promise.resolve()
			})
			const status = view.container.querySelector('[data-testid="status"]').textContent
			errorStates.push(status)
			expect(status).toBe('error:unavailable')

			act(() => view.container.querySelector('[data-testid="retry"]').click())
			await act(async () => {
				await Promise.resolve()
				await Promise.resolve()
			})

			expect(calls).toBe(2)
			expect(view.container.querySelector('[data-testid="status"]').textContent).toBe('ready:loaded')
			view.unmount()
		}

		expect(errorStates).toEqual(['error:unavailable', 'error:unavailable'])
	})

	it('uses a fresh component instance for a fresh mount', () => {
		let nextId = 0
		class Identity extends Component {
			constructor(props) {
				super(props)
				this.id = ++nextId
			}
			render() {
				return createElement('span', null, this.id)
			}
		}
		const IdentityView = Component.create(Identity)
		const first = mount(createElement(IdentityView))
		const firstId = first.container.textContent
		first.unmount()
		const second = mount(createElement(IdentityView))

		expect(second.container.textContent).not.toBe(firstId)
		second.unmount()
	})
})
