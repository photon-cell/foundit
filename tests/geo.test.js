import assert from 'node:assert/strict'
import test from 'node:test'
import { hasValidCoordinates, haversineDistanceKm } from '../src/utils/geo.js'

test('haversine distance returns zero for the same point and known distance for one degree', () => {
  assert.equal(haversineDistanceKm(0, 0, 0, 0), 0)
  assert.ok(Math.abs(haversineDistanceKm(0, 0, 0, 1) - 111.195) < 0.01)
})

test('coordinate helpers reject missing and out-of-range values', () => {
  assert.equal(hasValidCoordinates(27.7, 85.3), true)
  assert.equal(hasValidCoordinates(null, 85.3), false)
  assert.equal(haversineDistanceKm(91, 0, 0, 0), null)
  assert.equal(haversineDistanceKm(0, 0, 0, undefined), null)
})
