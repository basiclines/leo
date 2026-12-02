import { LEOElement, createElement, Fragment } from '../../src/leo'
import { catchComet, resetSky, sky } from './moonlight'

class SkyScore extends LEOElement {
	beforeMount() {
		this.data = sky
	}

	render() {
		return createElement('section', { className: 'panel', 'aria-label': 'Moonlight score' },
			createElement('h2', null, 'Night-sky score'),
			createElement('p', {
				className: 'score',
				role: 'status',
				'aria-live': 'polite',
				'aria-label': 'Stars collected'
			},
				`${this.data.stars} stars`),
			createElement('p', null,
				`${this.data.comets} ${this.data.comets === 1 ? 'comet' : 'comets'} caught`),
			createElement('p', { 'aria-live': 'polite' }, this.data.message))
	}
}

class SkyControls extends LEOElement {
	beforeMount() {
		this.data = sky
	}

	render() {
		return createElement('section', { className: 'panel' },
			createElement('h2', null, 'Your controls'),
			createElement(Fragment, null,
				createElement('p', null, 'Every comet adds three stars to the shared sky.'),
				createElement('div', { className: 'actions' },
					createElement('button', { onClick: catchComet }, 'Catch a comet'),
					createElement('button', { onClick: resetSky }, 'Reset the sky'))))
	}
}

customElements.define('sky-score', SkyScore)
customElements.define('sky-controls', SkyControls)
