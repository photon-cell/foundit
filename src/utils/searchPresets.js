export const SEARCH_PRESETS_LIMIT = 8
const STORAGE_KEY = 'foundit-search-presets'

function getStorageKey(userId) {
  return typeof userId === 'string' && userId.trim()
    ? `${STORAGE_KEY}:user:${encodeURIComponent(userId)}`
    : `${STORAGE_KEY}:guest`
}

function normalizeQuery(query) {
  const params = new URLSearchParams(typeof query === 'string' ? query.replace(/^\?/, '') : '')
  params.sort()
  return params.toString()
}

function normalizePreset(value) {
  if (!value || typeof value !== 'object') return null
  if (typeof value.id !== 'string' || !value.id.trim()) return null
  if (typeof value.name !== 'string' || !value.name.trim()) return null
  if (typeof value.query !== 'string') return null
  return {
    id: value.id,
    name: value.name.trim().slice(0, 80),
    query: value.query.replace(/^\?/, ''),
  }
}

function readPresets(userId) {
  try {
    const stored = globalThis.localStorage.getItem(getStorageKey(userId))
    if (!stored) return []
    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) throw new Error('Saved search presets must be a list.')
    return parsed.map(normalizePreset).filter(Boolean).slice(0, SEARCH_PRESETS_LIMIT)
  } catch (error) {
    console.warn('Unable to read saved search presets.', error)
    return []
  }
}

function writePresets(userId, presets) {
  try {
    globalThis.localStorage.setItem(getStorageKey(userId), JSON.stringify(presets))
  } catch (error) {
    console.error('Unable to save search presets.', error)
    throw new Error('Saved presets could not be stored in this browser.', { cause: error })
  }
}

function createPresetId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function listPresets(userId) {
  return readPresets(userId)
}

export function savePreset(userId, { name, query }) {
  const normalizedName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
  if (!normalizedName) throw new Error('Enter a name for this preset.')
  if (typeof query !== 'string') throw new Error('A search query is required for this preset.')

  const normalizedQuery = query.replace(/^\?/, '')
  const presets = readPresets(userId)
  if (presets.some((preset) => normalizeQuery(preset.query) === normalizeQuery(normalizedQuery))) {
    return { status: 'duplicate', presets }
  }
  if (presets.length >= SEARCH_PRESETS_LIMIT) return { status: 'limit', presets }

  const nextPresets = [{ id: createPresetId(), name: normalizedName, query: normalizedQuery }, ...presets]
  writePresets(userId, nextPresets)
  return { status: 'saved', presets: nextPresets }
}

export function renamePreset(userId, id, name) {
  const normalizedName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
  if (!normalizedName) return { status: 'invalid', presets: readPresets(userId) }

  const presets = readPresets(userId)
  if (!presets.some((preset) => preset.id === id)) return { status: 'not-found', presets }

  const nextPresets = presets.map((preset) => (
    preset.id === id ? { ...preset, name: normalizedName } : preset
  ))
  writePresets(userId, nextPresets)
  return { status: 'renamed', presets: nextPresets }
}

export function deletePreset(userId, id) {
  const presets = readPresets(userId)
  if (!presets.some((preset) => preset.id === id)) return { status: 'not-found', presets }

  const nextPresets = presets.filter((preset) => preset.id !== id)
  writePresets(userId, nextPresets)
  return { status: 'deleted', presets: nextPresets }
}

export function buildPresetLabel(searchParams) {
  const params = searchParams instanceof URLSearchParams
    ? searchParams
    : new URLSearchParams(typeof searchParams === 'string' ? searchParams : '')
  const parts = []
  const status = params.get('status')
  const category = params.get('category')
  const query = params.get('q')?.trim()

  if (status === 'lost' || status === 'found') parts.push(status[0].toUpperCase() + status.slice(1))
  if (category && category !== 'all') parts.push(category)
  if (query) parts.push(query)
  if (params.get('hideResolved') === 'true') parts.push('Unresolved')
  if (params.get('pinned') === 'true') parts.push('Has Map Pin')
  if (params.get('saved') === 'true') parts.push('Bookmarked')
  if (params.get('near') === '1') parts.push(`${params.get('radius') || '5'}km`)

  return (parts.join(' · ') || 'All reports').slice(0, 80)
}
