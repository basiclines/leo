import { createStore } from 'zustand/vanilla'

const stores = new WeakMap()
const snapshotStores = new WeakMap()

function createModelStore(target) {
	const store = createStore(() => Object.assign({}, target.attributes))
	stores.set(target, store)
	snapshotStores.set(target, Object.freeze({
		getSnapshot: store.getState,
		subscribe: store.subscribe
	}))
}

function modelStore(target) {
	return stores.get(target)
}

function snapshotStore(target) {
	return snapshotStores.get(target)
}

function updateModelStore(target) {
	modelStore(target).setState(Object.assign({}, target.attributes), true)
}

export { createModelStore, modelStore, snapshotStore, updateModelStore }
