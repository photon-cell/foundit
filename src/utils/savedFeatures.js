import { filterItems } from './format.js'

export const RECENT_ITEMS_STORAGE_KEY = 'foundit.recent-item-ids'
export const RECENT_ITEMS_LIMIT = 12
const SAVED_ITEMS_STORAGE_PREFIX = 'foundit.saved-item-ids'

const SEARCH_STATUSES = new Set(['all', 'lost', 'found'])
const SEARCH_SORTS = new Set(['newest', 'oldest', 'title'])

export function normalizeSavedSearchFilters(filters = {}) {
  const status = SEARCH_STATUSES.has(filters.status) ? filters.status : 'all'
  const sort = SEARCH_SORTS.has(filters.sort) ? filters.sort : 'newest'
  return {
    q: typeof filters.q === 'string' ? filters.q.trim() : '',
    status,
    category: typeof filters.category === 'string' ? filters.category.slice(0, 80) || 'all' : 'all',
    hideResolved: filters.hideResolved === true || filters.hideResolved === 'true',
    sort,
  }
}

export function hasSavedSearchCriteria(filters) {
  const normalized = normalizeSavedSearchFilters(filters)
  return Boolean(normalized.q || normalized.status !== 'all' || normalized.category !== 'all' || normalized.hideResolved)
}

export function matchesSavedSearch(item, filters) {
  const normalized = normalizeSavedSearchFilters(filters)
  if (!hasSavedSearchCriteria(normalized)) return false
  const isResolved = item.isResolved ?? item.is_resolved ?? false
  if (normalized.hideResolved && isResolved) return false

  const searchableItem = {
    ...item,
    brand: item.brand || '',
    isResolved,
  }
  return filterItems([searchableItem], {
    query: normalized.q,
    status: normalized.status,
    category: normalized.category === 'all' ? 'All items' : normalized.category,
  }).length > 0
}

export function buildSavedSearchUrl(filters) {
  const normalized = normalizeSavedSearchFilters(filters)
  const params = new URLSearchParams()
  if (normalized.q) params.set('q', normalized.q)
  if (normalized.status !== 'all') params.set('status', normalized.status)
  if (normalized.category !== 'all') params.set('category', normalized.category)
  if (normalized.hideResolved) params.set('hideResolved', 'true')
  if (normalized.sort !== 'newest') params.set('sort', normalized.sort)
  const query = params.toString()
  return query ? `/browse?${query}` : '/browse'
}

export function addRecentItemId(currentIds, itemId, limit = RECENT_ITEMS_LIMIT) {
  if (typeof itemId !== 'string' || !itemId.trim()) throw new Error('A valid report ID is required.')
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Recent report limit must be a positive integer.')
  const existingIds = Array.isArray(currentIds) ? currentIds : []
  const uniqueIds = [...new Set(existingIds.filter((id) => typeof id === 'string' && id !== itemId))]
  return [itemId, ...uniqueIds].slice(0, limit)
}

export function parseRecentItemIds(serializedIds, limit = RECENT_ITEMS_LIMIT) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Recent report limit must be a positive integer.')
  const ids = JSON.parse(serializedIds)
  if (!Array.isArray(ids)) throw new Error('Recent report history must be a list.')
  return [...new Set(ids.filter((id) => typeof id === 'string' && id.trim()))].slice(0, limit)
}

export function readRecentItemIds(storage) {
  const serializedIds = storage.getItem(RECENT_ITEMS_STORAGE_KEY)
  return serializedIds ? parseRecentItemIds(serializedIds) : []
}

export function writeRecentItemIds(storage, itemIds) {
  storage.setItem(RECENT_ITEMS_STORAGE_KEY, JSON.stringify(itemIds))
}

export function parseSavedItemIds(serializedIds) {
  const ids = JSON.parse(serializedIds)
  if (!Array.isArray(ids)) throw new Error('Saved reports must be a list.')
  return [...new Set(ids.filter((id) => typeof id === 'string' && id.trim()))]
}

export function readSavedItemIds(storage, userId) {
  if (typeof userId !== 'string' || !userId) throw new Error('A signed-in user is required to read saved reports.')
  const serializedIds = storage.getItem(`${SAVED_ITEMS_STORAGE_PREFIX}.${userId}`)
  return serializedIds ? parseSavedItemIds(serializedIds) : []
}

export function writeSavedItemIds(storage, userId, itemIds) {
  if (typeof userId !== 'string' || !userId) throw new Error('A signed-in user is required to save reports.')
  const ids = [...new Set(itemIds.filter((id) => typeof id === 'string' && id.trim()))]
  storage.setItem(`${SAVED_ITEMS_STORAGE_PREFIX}.${userId}`, JSON.stringify(ids))
  return ids
}
