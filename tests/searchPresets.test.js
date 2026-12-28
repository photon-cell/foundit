import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildPresetLabel,
  deletePreset,
  listPresets,
  renamePreset,
  savePreset,
} from '../src/utils/searchPresets.js'

function withMockStorage(callback) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, value),
    },
  })

  try {
    callback(values)
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', originalDescriptor)
    } else {
      delete globalThis.localStorage
    }
  }
}

test('presets use a guest key by default and isolate signed-in users', () => {
  withMockStorage((values) => {
    savePreset(null, { name: 'Guest search', query: 'q=wallet' })
    savePreset('user-a', { name: 'My search', query: 'q=phone' })

    assert.equal(values.has('foundit-search-presets:guest'), true)
    assert.equal(listPresets(null)[0].name, 'Guest search')
    assert.equal(listPresets('user-a')[0].name, 'My search')
    assert.deepEqual(listPresets('user-b'), [])
  })
})

test('presets reject equivalent duplicate searches and enforce the cap', () => {
  withMockStorage(() => {
    const first = savePreset(null, { name: 'Found phones', query: 'status=found&q=phone' })
    const duplicate = savePreset(null, { name: 'Phone reports', query: 'q=phone&status=found' })
    assert.equal(first.status, 'saved')
    assert.equal(duplicate.status, 'duplicate')

    for (let index = 1; index < 8; index += 1) {
      assert.equal(savePreset(null, { name: `Search ${index}`, query: `q=item-${index}` }).status, 'saved')
    }
    assert.equal(savePreset(null, { name: 'One too many', query: 'q=limit' }).status, 'limit')
    assert.equal(listPresets(null).length, 8)
  })
})

test('presets can be renamed, deleted, and given a readable filter label', () => {
  withMockStorage(() => {
    const { presets } = savePreset('user-a', { name: 'Old name', query: 'q=keys' })
    const presetId = presets[0].id

    assert.equal(renamePreset('user-a', presetId, 'Keys · Found').status, 'renamed')
    assert.equal(listPresets('user-a')[0].name, 'Keys · Found')
    assert.equal(deletePreset('user-a', presetId).status, 'deleted')
    assert.deepEqual(listPresets('user-a'), [])
    assert.equal(
      buildPresetLabel(new URLSearchParams('status=found&category=Electronics&near=1&radius=5')),
      'Found · Electronics · 5km',
    )
    assert.equal(buildPresetLabel(''), 'All reports')
  })
})

test('preset storage failures are surfaced to the caller', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem: () => { throw new Error('Storage disabled') },
    },
  })

  try {
    assert.throws(
      () => savePreset(null, { name: 'Search', query: 'q=bag' }),
      (error) => error.message.includes('could not be stored') && error.cause.message === 'Storage disabled',
    )
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', originalDescriptor)
    } else {
      delete globalThis.localStorage
    }
  }
})
