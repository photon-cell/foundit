import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addRecentItemId,
  buildSavedSearchUrl,
  matchesSavedSearch,
  parseSavedItemIds,
  parseRecentItemIds,
  readSavedItemIds,
  writeSavedItemIds,
} from '../src/utils/savedFeatures.js'

test('recent report history moves a viewed report to the front and enforces the limit', () => {
  assert.deepEqual(addRecentItemId(['a', 'b', 'c'], 'b', 3), ['b', 'a', 'c'])
  assert.deepEqual(addRecentItemId(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b'])
  assert.deepEqual(addRecentItemId(['a', 'a', 'b'], 'c', 4), ['c', 'a', 'b'])
})

test('recent report history parses only unique string IDs and rejects malformed storage', () => {
  assert.deepEqual(parseRecentItemIds('["a", "a", 3, "b"]'), ['a', 'b'])
  assert.throws(() => parseRecentItemIds('{"id":"a"}'), /must be a list/)
  assert.throws(() => parseRecentItemIds('{'), SyntaxError)
})

test('saved search matching honors query, status, category, and resolved filters', () => {
  const report = {
    title: 'Blue backpack',
    description: 'Found near the library',
    category: 'Bags',
    status: 'found',
    location: 'North campus',
    color: 'Blue',
    brand: 'Acme',
    is_resolved: false,
  }

  assert.equal(matchesSavedSearch(report, { q: 'library', status: 'found', category: 'Bags' }), true)
  assert.equal(matchesSavedSearch(report, { q: 'library', status: 'lost', category: 'Bags' }), false)
  assert.equal(matchesSavedSearch({ ...report, is_resolved: true }, { status: 'found', hideResolved: true }), false)
  assert.equal(matchesSavedSearch(report, {}), false)
})

test('saved search URLs preserve normalized filters', () => {
  assert.equal(
    buildSavedSearchUrl({ q: 'blue bag', status: 'found', category: 'Bags', hideResolved: true, sort: 'oldest' }),
    '/browse?q=blue+bag&status=found&category=Bags&hideResolved=true&sort=oldest',
  )
})

test('saved report IDs are stored separately per user and normalized', () => {
  const values = new Map()
  const storage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  }

  assert.deepEqual(writeSavedItemIds(storage, 'user-a', ['report-1', 'report-1', '']), ['report-1'])
  assert.deepEqual(readSavedItemIds(storage, 'user-a'), ['report-1'])
  assert.deepEqual(readSavedItemIds(storage, 'user-b'), [])
  assert.deepEqual(parseSavedItemIds('["report-2", 7, "report-2"]'), ['report-2'])
  assert.throws(() => parseSavedItemIds('{"id":"report-1"}'), /must be a list/)
})
