import 'native_shim'
import 'custom_elements'
import LEOObject from 'src/object'

class LEOElement extends HTMLElement {

	/*
	* Workaround until constructor() declaration is avaliable in major browsers
	* https://github.com/whatwg/html/pull/1404
	* */
	get isMounted() { return this._isMounted || false }
	set isMounted(value) { this._isMounted = value }

	connectedCallback() {
		/**
		 * Map of live attributes of the element
		 */
		this.attrs = new LEOObject(this.explodeAttributes())

		/**
		 * A handy place to put any data structure needed for rendering
		 */
		if (!this.data) this.data = new LEOObject({})

		this.beforeMount()
		this.renderStrategy(this.render())
		this.observeAttrsAndData()
		this.bind()
		this.mount()
		this.isMounted = true
	}

	disconnectedCallback() {
		this.attrs.off()
		this.data.off()
		this.dismount()
		if (this._boundEventListeners) {
			this._boundEventListeners.forEach(({ event, handler }) => {
				this.removeEventListener(event, handler)
			})
			this._boundEventListeners = []
		}
		this.isMounted = false
	}

	/**
	 * Fired when the element is about to be added in to the DOM. Triggered before the 1st render.
	 */
	beforeMount() {
	}

	/**
	 * Fired when the element is added in to the DOM
	 */
	mount() {
	}

	/**
	 * Fired when the element is removed from the DOM
	 */
	dismount() {
	}

	/**
	 * Override this method to prevent unwanted renders
	 * @param {string} property
	 * @param {any} value
	 * @return {bool}
	 */
	shouldRender(property, value) { return true }

	/**
	 * The render strategy, you can override it with yout own function.
	 * @param {string} content
	 */
	renderStrategy(content) {
		if (typeof content != 'undefined') {
			let range = document.createRange()
			range.selectNode(this)
			let documentFragment = range.createContextualFragment(content)
			while (this.firstChild) { this.removeChild(this.firstChild) }
			this.appendChild(documentFragment)
		}
	}

	/**
	 * Fired when any of .data or .attrs properties are modified.
	 * @return {string}
	 */
	render() {
	}

	/**
	 * Shorcut for querySelector
	 */
	find(selector) {
		return this.querySelector(selector)
	}

	/**
	 * Shorcut for querySelectorAll
	 */
	findAll(selector) {
		return this.querySelectorAll(selector)
	}

	observeAttrsAndData() {
		this.attrs.on('change', (value, property) => {
			if (this.shouldRender(property, value)) {
				if (value === null || !Object.prototype.hasOwnProperty.call(this.attrs, property)) {
					this.removeAttribute(property)
				} else {
					this.setAttribute(property, value)
				}
				this.renderStrategy(this.render())
			}
		})

		this.data.on('change', (value, property) => {
			if (this.shouldRender(property, value)) this.renderStrategy(this.render())
		})
	}

	explodeAttributes() {
		let explodedAttributes = {}
		for (var i = 0; i < this.attributes.length; i++) {
			explodedAttributes[this.attributes[i].name] = this.attributes[i].value
		}
		return explodedAttributes
	}

	/**
	 * Fired before mount() to allow proper event binding
	 */
	bind() {
		if (!this._boundEventListeners) this._boundEventListeners = []
		if (this.onScroll) this.bindEventListener('scroll', this.onScroll)
		if (this.onClick) this.bindEventListener('click', this.onClick)
		if (this.onMouseOver) this.bindEventListener('mouseover', this.onMouseOver)
		if (this.onMouseOut) this.bindEventListener('mouseout', this.onMouseOut)
		if (this.onMouseEnter) this.bindEventListener('mouseenter', this.onMouseEnter)
		if (this.onMouseLeave) this.bindEventListener('mouseleave', this.onMouseLeave)
		if (this.onKeyup) this.bindEventListener('keyup', this.onKeyup)
		if (this.onKeydown) this.bindEventListener('keydown', this.onKeydown)
		if (this.onChange) this.bindEventListener('change', this.onChange)
		if (this.onFocus) this.bindEventListener('focus', this.onFocus)
		if (this.onBlur) this.bindEventListener('blur', this.onBlur)
	}

	bindEventListener(event, handler) {
		this.addEventListener(event, handler)
		this._boundEventListeners.push({ event, handler })
	}

}

customElements.define('leo-element', LEOElement)
export default LEOElement