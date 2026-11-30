import assert from 'assert' // Node assert built-in library
import LEOObject from 'src/object'

describe('LEOObject', function() {

	const STRING_VALUE = 'value'

	describe('set/get value', function() {
		it('value should be assigned', function() {
			let TestModel = new LEOObject()
			TestModel.value = STRING_VALUE
			assert.equal(TestModel.value, STRING_VALUE)
		})
	})

	describe('.attributes', function() {
		it('value should be in the attributes hash', function() {
			let TestModel = new LEOObject()
			TestModel.value = STRING_VALUE
			assert.equal(TestModel.attributes.value, STRING_VALUE)
		})

		it('keeps attributes and change listeners in sync when the value type changes', function() {
			let TestModel = new LEOObject()
			let changes = []
			let valueChanges = []
			TestModel.on('change', (value, property) => changes.push([value, property]))
			TestModel.on('change:value', value => valueChanges.push(value))

			TestModel.value = 1
			assert.strictEqual(TestModel.value, 1)
			assert.strictEqual(TestModel.attributes.value, 1)

			TestModel.value = '1'
			assert.strictEqual(TestModel.value, '1')
			assert.strictEqual(TestModel.attributes.value, '1')
			assert.deepStrictEqual(changes, [[1, 'value'], ['1', 'value']])
			assert.deepStrictEqual(valueChanges, [1, '1'])

			TestModel.value = '1'
			assert.strictEqual(TestModel.value, '1')
			assert.strictEqual(TestModel.attributes.value, '1')
			assert.deepStrictEqual(changes, [[1, 'value'], ['1', 'value']])
			assert.deepStrictEqual(valueChanges, [1, '1'])
		})
	})

	describe('.clear()', function() {
		let TestModel = new LEOObject()
		TestModel.value = STRING_VALUE
		TestModel.clear()

		it('triggers each property change once and clears all attributes', function() {
			let TestModel = new LEOObject({ value: STRING_VALUE, other: STRING_VALUE })
			let changes = []
			let valueChanges = []
			let otherChanges = []
			TestModel.on('change', (value, property) => changes.push([value, property]))
			TestModel.on('change:value', (value, property) => valueChanges.push([value, property]))
			TestModel.on('change:other', (value, property) => otherChanges.push([value, property]))

			TestModel.clear()

			assert.deepEqual(changes, [[STRING_VALUE, 'value'], [STRING_VALUE, 'other']])
			assert.deepEqual(valueChanges, [[STRING_VALUE, 'value']])
			assert.deepEqual(otherChanges, [[STRING_VALUE, 'other']])
			assert.equal(typeof TestModel.value, 'undefined')
			assert.equal(typeof TestModel.other, 'undefined')
			assert.deepEqual(TestModel.attributes, {})
			assert.equal(TestModel.isEmpty, true)
		})

		it('does not trigger change events when clearing an empty model', function() {
			let TestModel = new LEOObject()
			let changes = 0
			TestModel.on('change', () => { changes++ })
			TestModel.on('change:value', () => { changes++ })

			TestModel.clear()

			assert.equal(changes, 0)
		})

		it('value should be undefined', function() {
			assert.equal(typeof TestModel.value, 'undefined')
		})

		it('value shouldn\'t be in the attributes hash', function() {
			assert.equal(typeof TestModel.attributes.value, 'undefined')
		})
	})

	describe('.clone()', function() {
		let TestModel = new LEOObject()
				TestModel.value = STRING_VALUE
		let ClonedModel = TestModel.clone()

		it('Cloned model should have value', function() {
			assert.equal(typeof ClonedModel.value, 'string')
		})

		it('Model should have different value than Cloned model', function() {
			ClonedModel.value = ''
			assert.notEqual(ClonedModel.value, TestModel.value)
		})

		it('preserves the subclass type and copies its attributes', function() {
			class TestObject extends LEOObject {
				testMethod() {
					return 'subclass'
				}
			}

			let Model = new TestObject({ value: STRING_VALUE })
			let Clone = Model.clone()

			assert.ok(Clone instanceof TestObject)
			assert.equal(Clone.testMethod(), 'subclass')
			assert.deepEqual(Clone.attributes, Model.attributes)
			assert.notStrictEqual(Clone.attributes, Model.attributes)
		})

		it('Cloned model should not trigger the original model listeners', function() {
			let Model = new LEOObject({ value: STRING_VALUE })
			let listenerValues = []
			Model.on('change:value', value => listenerValues.push(value))

			let Clone = Model.clone()
			Clone.value = 'clone value'
			assert.deepEqual(listenerValues, [])

			Model.value = 'original value'
			assert.deepEqual(listenerValues, ['original value'])
		})
	})

	describe('.has()', function() {
		it('should return false for a missing property', function() {
			let TestModel = new LEOObject()
			assert.equal(TestModel.has('missing'), false)
		})

		it('should return false for a null property', function() {
			let TestModel = new LEOObject({ value: null })
			assert.equal(TestModel.has('value'), false)
		})

		it('should return false for an undefined property', function() {
			let TestModel = new LEOObject({ value: undefined })
			assert.equal(TestModel.has('value'), false)
		})

		it('should return true for a property with a non-null value', function() {
			let TestModel = new LEOObject({ value: STRING_VALUE })
			assert.equal(TestModel.has('value'), true)
		})
	})

	describe('.on()', function() {
		it('callback should be fired', function(done) {
			let TestModel = new LEOObject()
			TestModel.on('change:value', function() {
				done()
			})
			TestModel.value = STRING_VALUE
		})

		it('callback should not be fired when a property is set with the same value', function(done) {
			let TestModel = new LEOObject({ value: STRING_VALUE })
			TestModel.on('change:value', function() {
				assert.fail('callback is fired for value')
			})
			TestModel.value = STRING_VALUE
			done()
		})
	})

	describe('.trigger()', function() {
		it('passes the value to matching event listeners only', function() {
			let TestModel = new LEOObject()
			let value = { message: STRING_VALUE }
			let receivedValues = []
			let unrelatedEventCalls = 0

			TestModel.on('custom:event', receivedValue => receivedValues.push(receivedValue))
			TestModel.on('custom:event', receivedValue => receivedValues.push(receivedValue))
			TestModel.on('other:event', () => { unrelatedEventCalls++ })

			TestModel.trigger('custom:event', value)

			assert.deepStrictEqual(receivedValues, [value, value])
			assert.strictEqual(unrelatedEventCalls, 0)
		})

		it('passes the value and property to matching event listeners only', function() {
			let TestModel = new LEOObject()
			let value = { message: STRING_VALUE }
			let property = 'message'
			let receivedArguments = []
			let unrelatedEventCalls = 0

			TestModel.on('custom:event', (receivedValue, receivedProperty) => {
				receivedArguments.push([receivedValue, receivedProperty])
			})
			TestModel.on('other:event', () => { unrelatedEventCalls++ })

			TestModel.trigger('custom:event', value, property)

			assert.deepStrictEqual(receivedArguments, [[value, property]])
			assert.strictEqual(unrelatedEventCalls, 0)
		})
	})

	describe('.off()', function() {
		it('callback should be removed for specific event', function(done) {
			let TestModel = new LEOObject()
			TestModel.on('change:value', function() {
				assert.fail('callback is fired for value')
			})
			TestModel.off('change:value')
			TestModel.value = STRING_VALUE
			done()
		})

		it('all callbacks for a specific event should be removed without affecting other events', function() {
			let TestModel = new LEOObject()
			let otherEventCalled = false
			TestModel.on('change:value', () => { assert.fail('callback is fired for value') })
			TestModel.on('change:value', () => { assert.fail('callback is fired for value') })
			TestModel.on('change:other', () => { otherEventCalled = true })

			TestModel.off('change:value')
			TestModel.value = STRING_VALUE
			TestModel.other = STRING_VALUE

			assert.equal(otherEventCalled, true)
		})

		it('callback should be removed for specific event and handler', function(done) {
			let TestModel = new LEOObject()
			let handler = () => { assert.fail('callback is fired for value') }
			TestModel.on('change:value', handler)
			TestModel.off('change:value', handler)
			TestModel.value = STRING_VALUE
			done()
		})

		it('all callbacks should be removed', function(done) {
			let TestModel = new LEOObject()
			TestModel.on('change:value1', () => { assert.fail('callback is fired for value1') })
			TestModel.on('change:value2', () => { assert.fail('callback is fired for value2') })
			TestModel.off()
			TestModel.value1 = STRING_VALUE
			TestModel.value2 = STRING_VALUE
			done()
		})
	})


	describe('.isEmpty', function() {
		let TestModel = new LEOObject()
		TestModel.value = STRING_VALUE

		it('should return false', function() {
			assert.equal(TestModel.isEmpty, false)
		})

		it('should return true', function() {
				TestModel.clear()
				assert.equal(TestModel.isEmpty, true)
		})
	})

	describe('.listenTo()', function() {
		it('callback should be fired', function(done) {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()
			TestModel.listenTo(ObservableModel, 'change:value', function(value) {
				done()
			})
			ObservableModel.value = STRING_VALUE
		})
	})

	describe('.stopListening()', function() {
		it('callback should be removed only for specific event', function(done) {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()
			TestModel.listenTo(ObservableModel, 'change:value1', function() {
				assert.fail('Callback is fired for value1')
			})
			TestModel.listenTo(ObservableModel, 'change:value2', function() {
				done()
			})

			TestModel.stopListening(ObservableModel, 'change:value1')
			ObservableModel.value1 = STRING_VALUE
			ObservableModel.value2 = STRING_VALUE
		})

		it('callback should be removed only for specific event and handler', function(done) {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()
			var func = () => { assert.fail('callback is fired for value') }

			TestModel.listenTo(ObservableModel, 'change:value', func)
			TestModel.listenTo(ObservableModel, 'change:value', function() { done() })
			TestModel.stopListening(ObservableModel, 'change:value', func)

			ObservableModel.value = STRING_VALUE
		})

		it('should release an observable after removing its last listener', function() {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()

			TestModel.listenTo(ObservableModel, 'change:value', () => {})
			TestModel.stopListening(ObservableModel, 'change:value')

			assert.deepEqual(TestModel.listenToReferences, [])
		})

		it('should retain an observable while another listener remains', function() {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()
			let handler = () => {}

			TestModel.listenTo(ObservableModel, 'change:value', handler)
			TestModel.listenTo(ObservableModel, 'change:other', () => {})
			TestModel.stopListening(ObservableModel, 'change:value', handler)

			assert.notEqual(TestModel.listenToReferences.indexOf(ObservableModel), -1)

			TestModel.stopListening(ObservableModel, 'change:other')
			assert.deepEqual(TestModel.listenToReferences, [])
		})

		it('should remove all owned listeners without leaving sparse entries', function() {
			let TestModel = new LEOObject()
			let OtherModel = new LEOObject()
			let ObservableModel = new LEOObject()

			TestModel.listenTo(ObservableModel, 'change:value', () => {})
			TestModel.listenTo(ObservableModel, 'change:other', () => {})
			OtherModel.listenTo(ObservableModel, 'change:value', () => {})
			TestModel.stopListening(ObservableModel)

			assert.strictEqual(ObservableModel.listeners.length, 1)
			assert.strictEqual(ObservableModel.listeners[0].owner, OtherModel)
			assert.ok(ObservableModel.listeners.every(listener => listener.owner !== TestModel))
		})

		it('all callbacks should be removed for specific model', function(done) {
			let TestModel = new LEOObject()
			let ObservableModel = new LEOObject()

			TestModel.listenTo(ObservableModel, 'change:value1', () => { assert.fail('callback is fired for value1') })
			TestModel.listenTo(ObservableModel, 'change:value2', () => { assert.fail('callback is fired for value2') })
			TestModel.stopListening(ObservableModel)

			ObservableModel.value1 = STRING_VALUE
			ObservableModel.value2 = STRING_VALUE
			done()
		})

		it('all callbacks should be removed for all models', function(done) {
			let TestModel = new LEOObject()
			let ObservableModel1 = new LEOObject()
			let ObservableModel2 = new LEOObject()

			TestModel.listenTo(ObservableModel1, 'change:value', () => { assert.fail('callback is fired for ObservableModel1') })
			TestModel.listenTo(ObservableModel2, 'change:value', () => { assert.fail('callback is fired for ObservableModel2') })
			TestModel.stopListening()

			ObservableModel1.value = STRING_VALUE
			ObservableModel2.value = STRING_VALUE
			done()
		})

	})

})