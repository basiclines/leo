import { LEOElement, createElement, Fragment } from '../../src/leo'
import { directory } from './directory'

function option(value, label) {
	return createElement('option', { value }, label)
}

class OperationsDirectory extends LEOElement {
	beforeMount() {
		this.data = directory
	}

	dismount() {
		directory.destroy()
	}

	render() {
		const data = this.data
		const rows = directory.visibleRecords
		const selected = directory.records.find(record => record.id === data.selectedId)
		return createElement('section', { className: 'workspace', 'aria-label': 'Operations workspace' },
			createElement('div', { className: 'actions' },
				createElement('button', { onClick: () => directory.loadScheduled() }, 'Load scheduled snapshot'),
				createElement('button', { onClick: () => directory.loadNewest() }, 'Load newest snapshot'),
				createElement('button', {
					disabled: data.status !== 'loading',
					onClick: () => directory.cancel()
				}, 'Cancel load'),
				data.status === 'error'
					? createElement('button', { onClick: () => directory.retry() }, 'Retry load')
					: null),
			createElement('p', {
				className: 'status',
				'data-state': data.status,
				role: data.status === 'error' ? 'alert' : 'status',
				'aria-live': data.status === 'error' ? 'assertive' : 'polite'
			}, data.statusMessage),
			createElement('div', { className: 'controls' },
				createElement('label', null, 'Search records',
					createElement('input', {
						type: 'search',
						value: data.query,
						onInput: event => directory.setQuery(event.target.value)
					})),
				createElement('label', null, 'Region',
					createElement('select', {
						value: data.region,
						onChange: event => directory.setRegion(event.target.value)
					},
					option('All regions', 'All regions'),
					option('North', 'North'),
					option('South', 'South'),
					option('East', 'East'),
					option('West', 'West'))),
				createElement('label', null, 'Sort records',
					createElement('select', {
						value: data.sort,
						onChange: event => directory.setSort(event.target.value)
					},
					option('case', 'Case number'),
					option('tasks', 'Most open tasks'))),
				createElement('label', { className: 'checkbox' },
					createElement('input', {
						type: 'checkbox',
						checked: data.failNext,
						onChange: event => directory.setFailNext(event.target.checked)
					}),
					'Simulate next request failure')),
			createElement('p', { 'aria-live': 'polite' },
				`${rows.length} matching records${data.records.length ? ` of ${data.records.length}` : ''}`),
			createElement('p', { className: 'selection', 'aria-live': 'polite' },
				selected ? `Selected ${selected.id}: ${selected.service}, ${selected.region}.` : 'No case selected.'),
			data.records.length
				? createElement('div', { className: 'table-wrap' },
					createElement('table', null,
						createElement('caption', null, 'Local service case snapshot'),
						createElement('thead', null,
							createElement('tr', null,
								createElement('th', { scope: 'col' }, 'Case'),
								createElement('th', { scope: 'col' }, 'Region'),
								createElement('th', { scope: 'col' }, 'Service'),
								createElement('th', { scope: 'col' }, 'Owner'),
								createElement('th', { scope: 'col' }, 'Priority'),
								createElement('th', { scope: 'col' }, 'Open tasks'),
								createElement('th', { scope: 'col' }, 'Snapshot'),
								createElement('th', { scope: 'col' }, 'Select'))),
						createElement('tbody', null, rows.map(record =>
							createElement('tr', {
								key: record.id,
								'data-selected': record.id === data.selectedId
							},
							createElement('th', { scope: 'row' }, record.id),
							createElement('td', null, record.region),
							createElement('td', null, record.service),
							createElement('td', null, record.owner),
							createElement('td', null, record.priority),
							createElement('td', null, String(record.openTasks)),
							createElement('td', null, record.revision),
							createElement('td', null,
								createElement('button', {
									'aria-label': `Select ${record.id}`,
									onClick: () => directory.selectRecord(record.id)
								}, 'Select')))))) )
				: createElement(Fragment, null,
					createElement('p', null, 'Load a snapshot to inspect its service cases.'),
					data.error ? createElement('p', null, data.error) : null))
	}
}

customElements.define('operations-directory', OperationsDirectory)
