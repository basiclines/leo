import { LEOObject } from '../../src/leo'

export const sky = new LEOObject({
	stars: 0,
	comets: 0,
	message: 'The sky is waiting for its first comet.'
})

export function catchComet() {
	sky.setState(previous => ({
		stars: previous.stars + 3,
		comets: previous.comets + 1,
		message: `Comet caught! ${previous.comets + 1} ${previous.comets === 0 ? 'comet' : 'comets'} in the sky.`
	}))
}

export function resetSky() {
	sky.setState({
		stars: 0,
		comets: 0,
		message: 'The sky is ready for another round.'
	})
}
