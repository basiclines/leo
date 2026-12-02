import { LEOObject } from '../../src/leo'
import { records } from './records'

class Directory extends LEOObject {
	constructor() {
		super({
			query: '',
			region: 'All regions',
			sort: 'case',
			status: 'idle',
			statusMessage: 'Ready to load 120 deterministic local records.',
			error: '',
			failNext: false,
			records: [],
			selectedId: ''
		})
		this.requestVersion = 0
		this.pendingTimer = null
	}

	loadScheduled() {
		return this.loadSnapshot({ snapshot: 'scheduled', delay: 220 })
	}

	loadNewest() {
		return this.loadSnapshot({ snapshot: 'newest', delay: 25 })
	}

	retry() {
		return this.loadSnapshot({ snapshot: 'retry', delay: 45 })
	}

	loadSnapshot({ snapshot, delay }) {
		const request = ++this.requestVersion
		const shouldFail = this.failNext
		const nextStatus = shouldFail
			? { failNext: false }
			: {}
		this.setState(Object.assign(nextStatus, {
			status: 'loading',
			error: '',
			statusMessage: `Loading ${snapshot} snapshot…`
		}))
		return new Promise(resolve => {
			const timer = setTimeout(() => {
				if (request !== this.requestVersion) {
					resolve('stale')
					return
				}
				this.pendingTimer = null
				if (shouldFail) {
					this.setState({
						status: 'error',
						error: 'The local service simulated a temporary failure.',
						statusMessage: 'Could not load the directory. Retry to try again.'
					})
					resolve('error')
					return
				}
				const loadedRecords = snapshot === 'newest'
					? records.map(record => Object.assign({}, record, { revision: 'newest' }))
					: records.map(record => Object.assign({}, record, { revision: 'scheduled' }))
				this.setState({
					records: loadedRecords,
					status: 'ready',
					error: '',
					statusMessage: `${snapshot === 'newest' ? 'Newest' : 'Scheduled'} snapshot loaded: ${loadedRecords.length} records.`
				})
				resolve('loaded')
			}, delay)
			this.pendingTimer = timer
		})
	}

	cancel() {
		if (this.status !== 'loading') return
		this.requestVersion += 1
		clearTimeout(this.pendingTimer)
		this.pendingTimer = null
		this.setState({
			status: 'cancelled',
			error: '',
			statusMessage: 'Loading cancelled. Any loaded records were kept.'
		})
	}

	setQuery(query) {
		this.setState({ query })
	}

	setRegion(region) {
		this.setState({ region })
	}

	setSort(sort) {
		this.setState({ sort })
	}

	setFailNext(failNext) {
		this.setState({ failNext })
	}

	selectRecord(selectedId) {
		this.setState({ selectedId })
	}

	get visibleRecords() {
		const query = this.query.trim().toLowerCase()
		return this.records
			.filter(record => this.region === 'All regions' || record.region === this.region)
			.filter(record => !query || [record.id, record.owner, record.service, record.priority]
				.some(value => value.toLowerCase().includes(query)))
			.slice()
			.sort((left, right) => this.sort === 'tasks'
				? right.openTasks - left.openTasks || left.id.localeCompare(right.id)
				: left.id.localeCompare(right.id))
	}

	destroy() {
		this.cancel()
	}
}

export const directory = new Directory()
