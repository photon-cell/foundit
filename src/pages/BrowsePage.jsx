import { BookmarkCheck, BookmarkPlus, Grid2X2, LocateFixed, Map as MapIcon, Pencil, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import { ItemGridSkeleton } from '../components/Skeletons.jsx'
import { categories } from '../data/items.js'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'
import { useSavedFeatures } from '../hooks/useSavedFeatures.js'
import { useToast } from '../hooks/useToast.js'
import { hasSavedSearchCriteria, normalizeSavedSearchFilters } from '../utils/savedFeatures.js'
import { filterItems } from '../utils/format.js'
import { hasValidCoordinates, haversineDistanceKm } from '../utils/geo.js'
import {
  buildPresetLabel,
  deletePreset,
  listPresets,
  renamePreset,
  savePreset,
} from '../utils/searchPresets.js'

const LocationMap = lazy(() => import('../components/LocationMap.jsx'))

const statuses = [
  ['all', 'All'],
  ['lost', 'Lost'],
  ['found', 'Found'],
]

const sortOptions = [
  ['newest', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['title', 'Title A–Z'],
  ['nearest', 'Nearest first'],
]

const filterDefaults = {
  q: '',
  status: 'all',
  category: 'all',
  hideResolved: 'false',
  sort: 'newest',
  saved: 'false',
  pinned: 'false',
}

const categoryOptions = categories.filter((category) => category !== 'All items')
const nearbyStorageKey = 'foundit.nearby-origin'
const radiusOptions = [1, 5, 15, 50]
const filterParamKeys = ['q', 'status', 'category', 'hideResolved', 'sort', 'near', 'radius', 'saved', 'pinned']

function getItemTimestamp(item) {
  const timestamp = new Date(item.createdAt || `${item.date}T12:00:00`).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function hasMapCoordinates(item) {
  return hasValidCoordinates(item.latitude, item.longitude)
}

function getNearbyOrigin() {
  try {
    const storedOrigin = window.sessionStorage.getItem(nearbyStorageKey)
    if (!storedOrigin) return null
    const origin = JSON.parse(storedOrigin)
    return hasValidCoordinates(origin?.latitude, origin?.longitude) ? origin : null
  } catch (error) {
    console.warn('Unable to restore the nearby search location.', error)
    return null
  }
}

function distanceFromOrigin(item, origin) {
  if (!origin || !hasMapCoordinates(item)) return null
  return haversineDistanceKm(origin.latitude, origin.longitude, item.latitude, item.longitude)
}

function geolocationErrorMessage(error) {
  if (error?.code === 1) return 'Location permission was denied. Allow location access and try again.'
  if (error?.code === 2) return 'Your location is unavailable right now. Try again or browse without distance filtering.'
  if (error?.code === 3) return 'Finding your location timed out. Try again or browse without distance filtering.'
  return 'We could not access your location. Try again or browse without distance filtering.'
}

function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const [viewMode, setViewMode] = useState('grid')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [saveSearchOpen, setSaveSearchOpen] = useState(false)
  const [searchName, setSearchName] = useState('')
  const [savingSearch, setSavingSearch] = useState(false)
  const [savePresetOpen, setSavePresetOpen] = useState(false)
  const [presetName, setPresetName] = useState('')
  const [renamingPresetId, setRenamingPresetId] = useState('')
  const [renamingPresetName, setRenamingPresetName] = useState('')
  const [, setPresetRevision] = useState(0)
  const [nearOrigin, setNearOrigin] = useState(getNearbyOrigin)
  const [locating, setLocating] = useState(false)
  const { items, loading, error, refreshItems } = useItems()
  const { user, loading: authLoading } = useAuth()
  const { createSavedSearch, savedItemIds, loading: savedFeaturesLoading } = useSavedFeatures()
  const toast = useToast()
  const presets = authLoading ? [] : listPresets(user?.id)
  const query = searchParams.get('q') || ''
  const statusValue = searchParams.get('status')
  const status = statuses.some(([value]) => value === statusValue) ? statusValue : 'all'
  const categoryValue = searchParams.get('category')
  const category = categoryOptions.includes(categoryValue) ? categoryValue : 'all'
  const hideResolved = searchParams.get('hideResolved') === 'true'
  const nearEnabled = searchParams.get('near') === '1'
  const radiusValue = searchParams.get('radius')
  const radius = radiusOptions.includes(Number(radiusValue)) ? Number(radiusValue) : 5
  const savedOnly = searchParams.get('saved') === 'true'
  const pinnedOnly = searchParams.get('pinned') === 'true'
  const sortValue = searchParams.get('sort')
  const sort = sortOptions.some(([value]) => value === sortValue) ? sortValue : 'newest'

  const baseSearchResults = useMemo(
    () => filterItems(items, {
      query,
      status,
      category: category === 'all' ? 'All items' : category,
    }).filter((item) =>
      (!hideResolved || !item.isResolved) &&
      (!savedOnly || savedItemIds.includes(item.id)),
    ),
    [items, query, status, category, hideResolved, savedOnly, savedItemIds],
  )

  const searchResults = useMemo(
    () => pinnedOnly ? baseSearchResults.filter(hasMapCoordinates) : baseSearchResults,
    [baseSearchResults, pinnedOnly],
  )

  const filteredItems = useMemo(() => {
    const matches = nearEnabled && nearOrigin
      ? searchResults.filter((item) => {
        const distance = distanceFromOrigin(item, nearOrigin)
        return distance !== null && distance <= radius
      })
      : [...searchResults]
    return matches.sort((first, second) => {
      if (sort === 'nearest' && nearEnabled && nearOrigin) {
        const distanceDifference =
          distanceFromOrigin(first, nearOrigin) - distanceFromOrigin(second, nearOrigin)
        if (distanceDifference) return distanceDifference
      }
      if (sort === 'title') return first.title.localeCompare(second.title, undefined, { sensitivity: 'base' })
      const dateDifference = getItemTimestamp(second) - getItemTimestamp(first)
      return sort === 'oldest' ? -dateDifference : dateDifference
    })
  }, [nearEnabled, nearOrigin, radius, searchResults, sort])

  const pinnedItems = useMemo(() => filteredItems.filter(hasMapCoordinates), [filteredItems])
  const unpinnedCount = filteredItems.length - pinnedItems.length
  const pinnedCount = baseSearchResults.filter(hasMapCoordinates).length
  const unlocatedCount = baseSearchResults.length - pinnedCount
  const hasActiveFilters = Boolean(
    query.trim() || status !== 'all' || category !== 'all' || hideResolved ||
    sort !== 'newest' || nearEnabled || savedOnly || pinnedOnly,
  )
  const savedSearchFilters = normalizeSavedSearchFilters({ q: query, status, category, hideResolved, sort })
  const canSaveSearch = hasSavedSearchCriteria(savedSearchFilters)

  function updateFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams)
    if (!value || value === filterDefaults[key] || (key === 'q' && !value.trim())) {
      nextParams.delete(key)
    } else {
      nextParams.set(key, value)
    }
    setSearchParams(nextParams, { replace: true })
  }

  function resetFilters() {
    const nextParams = new URLSearchParams(searchParams)
    filterParamKeys.forEach((key) => nextParams.delete(key))
    setNearOrigin(null)
    try {
      window.sessionStorage.removeItem(nearbyStorageKey)
    } catch (storageError) {
      console.warn('Unable to clear the nearby search location.', storageError)
    }
    setSearchParams(nextParams, { replace: true })
  }

  function handleRadiusChange(value) {
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)
      nextParams.set('radius', value)
      return nextParams
    }, { replace: true })
  }

  function handleNearMe() {
    if (nearEnabled && nearOrigin) {
      setNearOrigin(null)
      try {
        window.sessionStorage.removeItem(nearbyStorageKey)
      } catch (storageError) {
        console.warn('Unable to clear the nearby search location.', storageError)
      }
      setSearchParams((currentParams) => {
        const nextParams = new URLSearchParams(currentParams)
        nextParams.delete('near')
        nextParams.delete('radius')
        if (nextParams.get('sort') === 'nearest') nextParams.delete('sort')
        return nextParams
      }, { replace: true })
      return
    }

    if (!navigator.geolocation) {
      toast.error('Location access is not available in this browser.')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const origin = { latitude: coords.latitude, longitude: coords.longitude }
        if (!hasValidCoordinates(origin.latitude, origin.longitude)) {
          setLocating(false)
          toast.error('Your browser returned an invalid location. Browse without distance filtering or try again.')
          return
        }
        setNearOrigin(origin)
        try {
          window.sessionStorage.setItem(nearbyStorageKey, JSON.stringify(origin))
        } catch (storageError) {
          console.warn('Unable to keep the nearby search location for this tab.', storageError)
        }
        setSearchParams((currentParams) => {
          const nextParams = new URLSearchParams(currentParams)
          nextParams.set('near', '1')
          nextParams.set('radius', String(radius))
          return nextParams
        }, { replace: true })
        setLocating(false)
        toast.success(`Showing reports within ${radius} km.`)
      },
      (geolocationError) => {
        setLocating(false)
        if (nearEnabled) {
          setSearchParams((currentParams) => {
            const nextParams = new URLSearchParams(currentParams)
            nextParams.delete('near')
            nextParams.delete('radius')
            if (nextParams.get('sort') === 'nearest') nextParams.delete('sort')
            return nextParams
          }, { replace: true })
        }
        toast.error(geolocationErrorMessage(geolocationError))
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 },
    )
  }

  async function handleSaveSearch(event) {
    event.preventDefault()
    setSavingSearch(true)
    try {
      await createSavedSearch({ name: searchName.trim(), filters: savedSearchFilters })
      setSaveSearchOpen(false)
      setSearchName('')
      toast.success('Search saved. We’ll alert you when a new report matches.')
    } catch (saveError) {
      toast.error(saveError?.message || 'Unable to save this search.')
    } finally {
      setSavingSearch(false)
    }
  }

  function openSaveSearch() {
    const suggestedName = [
      query.trim(),
      category !== 'all' ? category : '',
      status !== 'all' ? status : '',
    ].filter(Boolean).join(' · ').slice(0, 80)
    setSearchName(suggestedName || 'My saved search')
    setSaveSearchOpen(true)
  }

  function openPresetEditor() {
    setPresetName(buildPresetLabel(searchParams))
    setSavePresetOpen(true)
  }

  function closePresetEditor() {
    setSavePresetOpen(false)
    setPresetName('')
  }

  function handlePresetInputKeyDown(event) {
    if (event.key === 'Escape') closePresetEditor()
  }

  function handleSavePreset(event) {
    event.preventDefault()
    try {
      const result = savePreset(user?.id, { name: presetName, query: searchParams.toString() })
      if (result.status === 'duplicate') {
        toast.info('That search is already saved as a preset.')
        return
      }
      if (result.status === 'limit') {
        toast.error('You can save up to 8 presets. Delete one before adding another.')
        return
      }
      setPresetRevision((revision) => revision + 1)
      closePresetEditor()
      toast.success('Search preset saved.')
    } catch (presetError) {
      toast.error(presetError?.message || 'Unable to save this preset.')
    }
  }

  function applyPreset(preset) {
    setSearchParams(new URLSearchParams(preset.query), { replace: true })
    toast.success(`Applied "${preset.name}".`)
  }

  function startRenamePreset(preset) {
    setRenamingPresetId(preset.id)
    setRenamingPresetName(preset.name)
  }

  function cancelRenamePreset() {
    setRenamingPresetId('')
    setRenamingPresetName('')
  }

  function handleRenamePreset(event, presetId) {
    event.preventDefault()
    try {
      const result = renamePreset(user?.id, presetId, renamingPresetName)
      if (result.status !== 'renamed') {
        toast.error(result.status === 'invalid' ? 'Enter a name for this preset.' : 'That preset is no longer available.')
        return
      }
      setPresetRevision((revision) => revision + 1)
      cancelRenamePreset()
      toast.success('Preset renamed.')
    } catch (presetError) {
      toast.error(presetError?.message || 'Unable to rename this preset.')
    }
  }

  function handleDeletePreset(preset) {
    try {
      const result = deletePreset(user?.id, preset.id)
      if (result.status !== 'deleted') {
        toast.error('That preset is no longer available.')
        return
      }
      setPresetRevision((revision) => revision + 1)
      toast.success(`Deleted "${preset.name}".`)
    } catch (presetError) {
      toast.error(presetError?.message || 'Unable to delete this preset.')
    }
  }

  return (
    <>
      <title>Browse lost and found reports — FoundIt</title>
      <div className="browse-page">
      <section className="browse-heading">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>Browse items</span></div>
          <div className="browse-heading-row">
            <div><span className="eyebrow">The community board</span><h1>Find it out there.</h1><p>Every report is a little chance to bring something back.</p></div>
            <span className="browse-count"><strong>{items.length.toString().padStart(2, '0')}</strong><span>reports<br />to explore</span></span>
          </div>
        </div>
      </section>
      <section className="container browse-content">
        <div className="browse-discovery-tools">
          <div className="browse-quick-filters" aria-label="Quick filters" role="group">
            <span className="browse-quick-label">Quick filters</span>
            <button
              aria-pressed={hideResolved}
              className={`browse-quick-chip${hideResolved ? ' is-active' : ''}`}
              onClick={() => updateFilter('hideResolved', hideResolved ? 'false' : 'true')}
              type="button"
            >
              Unresolved
            </button>
            <button
              aria-pressed={pinnedOnly}
              className={`browse-quick-chip${pinnedOnly ? ' is-active' : ''}`}
              onClick={() => updateFilter('pinned', pinnedOnly ? 'false' : 'true')}
              type="button"
            >
              Has Map Pin <span>{pinnedCount}</span>
            </button>
            <button
              aria-pressed={savedOnly}
              className={`browse-quick-chip${savedOnly ? ' is-active' : ''}`}
              onClick={() => updateFilter('saved', savedOnly ? 'false' : 'true')}
              type="button"
            >
              Bookmarked{savedItemIds.length > 0 && <span>{savedItemIds.length}</span>}
            </button>
            <button
              aria-pressed={Boolean(nearEnabled && nearOrigin)}
              className={`browse-quick-chip${nearEnabled && nearOrigin ? ' is-active' : ''}`}
              disabled={locating}
              onClick={handleNearMe}
              type="button"
            >
              {locating ? 'Locating…' : `Nearby${nearEnabled && nearOrigin ? ` · ${radius} km` : ''}`}
            </button>
            {unlocatedCount > 0 && (
              <span className="browse-quick-hint">
                {unlocatedCount} {unlocatedCount === 1 ? 'report has' : 'reports have'} no map pin
              </span>
            )}
          </div>
          <section aria-label="Saved search presets" className="browse-presets">
            <div className="browse-presets-heading">
              <span>Saved presets <small>{presets.length}/8</small></span>
              {!savePresetOpen && (
                <button className="browse-preset-save-trigger" disabled={authLoading} onClick={openPresetEditor} type="button">
                  <BookmarkPlus aria-hidden="true" size={14} /> Save current search
                </button>
              )}
            </div>
            {presets.length > 0 && (
              <div aria-label="Your saved search presets" className="browse-preset-list" role="list">
                {presets.map((preset) => renamingPresetId === preset.id ? (
                  <form className="browse-preset-rename" key={preset.id} onSubmit={(event) => handleRenamePreset(event, preset.id)} role="listitem">
                    <label className="sr-only" htmlFor={`rename-preset-${preset.id}`}>Rename {preset.name}</label>
                    <input
                      autoFocus
                      id={`rename-preset-${preset.id}`}
                      maxLength="80"
                      onChange={(event) => setRenamingPresetName(event.target.value)}
                      onKeyDown={(event) => { if (event.key === 'Escape') cancelRenamePreset() }}
                      value={renamingPresetName}
                    />
                    <button aria-label={`Save name for ${preset.name}`} type="submit">Save</button>
                    <button aria-label={`Cancel renaming ${preset.name}`} onClick={cancelRenamePreset} type="button"><X size={14} /></button>
                  </form>
                ) : (
                  <div className="browse-preset-pill" key={preset.id} role="listitem">
                    <button className="browse-preset-apply" onClick={() => applyPreset(preset)} type="button">{preset.name}</button>
                    <button aria-label={`Rename ${preset.name}`} className="browse-preset-action" onClick={() => startRenamePreset(preset)} type="button"><Pencil size={13} /></button>
                    <button aria-label={`Delete ${preset.name}`} className="browse-preset-action" onClick={() => handleDeletePreset(preset)} type="button"><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}
            {savePresetOpen && (
              <form className="browse-preset-editor" onSubmit={handleSavePreset}>
                <label>
                  <span>Preset name</span>
                  <input
                    aria-label="Preset name"
                    autoFocus
                    maxLength="80"
                    onChange={(event) => setPresetName(event.target.value)}
                    onKeyDown={handlePresetInputKeyDown}
                    value={presetName}
                  />
                </label>
                <div>
                  <button className="button button-primary" disabled={!presetName.trim()} type="submit">Save preset</button>
                  <button className="saved-search-cancel" onClick={closePresetEditor} type="button">Cancel</button>
                </div>
              </form>
            )}
          </section>
        </div>
        <div className={`browse-filter-sheet${mobileFiltersOpen ? ' is-open' : ''}`}>
        <button
          aria-controls="browse-filter-panel"
          aria-expanded={mobileFiltersOpen}
          className="browse-filter-drawer-trigger"
          onClick={() => setMobileFiltersOpen((open) => !open)}
          type="button"
        >
          <SlidersHorizontal aria-hidden="true" size={16} />
          {mobileFiltersOpen ? 'Hide filters' : 'Filters'}
          {hasActiveFilters && <span>On</span>}
        </button>
        <div className="browse-filter-bar" id="browse-filter-panel">
          <div className="browse-search-control">
            <Search size={17} aria-hidden="true" />
            <label className="sr-only" htmlFor="browse-search">Search reports</label>
            <input
              id="browse-search"
              aria-label="Search by title, description, location, category, color, or brand"
              type="search"
              placeholder="Search items, places, colors, or brands"
              value={query}
              onChange={(event) => updateFilter('q', event.target.value)}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="browse-search-clear"
                onClick={() => updateFilter('q', '')}
                type="button"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <div className="filter-tabs" role="group" aria-label="Filter by report status">
            {statuses.map(([value, label]) => (
              <button
                aria-pressed={status === value}
                className={`filter-tab${status === value ? ' selected' : ''}`}
                key={value}
                onClick={() => updateFilter('status', value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="browse-select-filter">
            <span>Category</span>
            <select aria-label="Filter by category" value={category} onChange={(event) => updateFilter('category', event.target.value)}>
              <option value="all">All categories</option>
              {categoryOptions.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="browse-select-filter">
            <span>Sort</span>
            <select aria-label="Sort reports" value={sort} onChange={(event) => updateFilter('sort', event.target.value)}>
              {sortOptions.map(([value, label]) => <option disabled={value === 'nearest' && !nearEnabled} key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <div className="browse-proximity-controls">
            <button
              aria-pressed={Boolean(nearEnabled && nearOrigin)}
              className={`browse-near-toggle${nearEnabled && nearOrigin ? ' is-active' : ''}`}
              disabled={locating}
              onClick={handleNearMe}
              type="button"
            >
              <LocateFixed aria-hidden="true" size={15} />
              {locating ? 'Locating…' : nearEnabled && nearOrigin ? 'Near me on' : 'Near me'}
            </button>
            {nearEnabled && (
              <label className="browse-select-filter browse-radius-filter">
                <span>Within</span>
                <select aria-label="Nearby search radius" onChange={(event) => handleRadiusChange(event.target.value)} value={radius}>
                  {radiusOptions.map((value) => <option key={value} value={value}>{value} km</option>)}
                </select>
              </label>
            )}
          </div>
          <label className="browse-resolved-toggle">
            <input
              aria-label="Hide resolved reports"
              checked={hideResolved}
              onChange={(event) => updateFilter('hideResolved', event.target.checked ? 'true' : 'false')}
              type="checkbox"
            />
            <span>Hide resolved</span>
          </label>
          <button className="browse-filter-drawer-done" onClick={() => setMobileFiltersOpen(false)} type="button">Done</button>
        </div>
        </div>
        <div className="browse-search-meta">
          <span><Sparkles size={14} /> Search by title, description, place, color, or brand</span>
          <Link to="/report">Can’t find it? Report it <span>→</span></Link>
        </div>
        {nearEnabled && (
          <div className="browse-nearby-note" role="status">
            {nearOrigin
              ? <span>Within {radius} km of your location. {unlocatedCount > 0 && `${unlocatedCount} ${unlocatedCount === 1 ? 'report has' : 'reports have'} no location pin and are excluded from distance results.`}</span>
              : <span>Use Near me to allow location access in this tab. The filter remains inactive until your location is available. {unlocatedCount > 0 && `${unlocatedCount} ${unlocatedCount === 1 ? 'report has' : 'reports have'} no location pin.`}</span>}
          </div>
        )}
        {savedOnly && !user && (
          <div className="browse-nearby-note" role="status">Sign in to view reports saved to your account.</div>
        )}
        <div className="browse-results-bar">
          <span aria-live="polite">
            Showing <strong>{filteredItems.length} of {items.length} {items.length === 1 ? 'report' : 'reports'}</strong>
          </span>
          <div className="browse-results-actions">
            <div aria-label="Results view" className="browse-view-toggle" role="group">
              <button aria-pressed={viewMode === 'grid'} className={viewMode === 'grid' ? 'selected' : ''} onClick={() => setViewMode('grid')} type="button"><Grid2X2 size={14} /> Grid</button>
              <button aria-pressed={viewMode === 'map'} className={viewMode === 'map' ? 'selected' : ''} onClick={() => setViewMode('map')} type="button"><MapIcon size={14} /> Map</button>
            </div>
            {user && (
              <button
                aria-pressed={savedOnly}
                className={`browse-saved-filter${savedOnly ? ' is-active' : ''}`}
                onClick={() => updateFilter('saved', savedOnly ? 'false' : 'true')}
                type="button"
              >
                {savedOnly ? <BookmarkCheck size={14} /> : <BookmarkPlus size={14} />}
                Saved{savedItemIds.length > 0 ? ` (${savedItemIds.length})` : ''}
              </button>
            )}
            {canSaveSearch && !saveSearchOpen && (user ? (
              <button className="browse-save-search" disabled={savingSearch || savedFeaturesLoading} onClick={openSaveSearch} type="button"><BookmarkPlus size={14} /> Save alert</button>
            ) : (
              <Link className="browse-save-search" to="/auth" state={{ from: location }}><BookmarkPlus size={14} /> Sign in to save alert</Link>
            ))}
            {hasActiveFilters && (
              <button className="browse-clear-filters" onClick={resetFilters} type="button">Clear all filters</button>
            )}
          </div>
        </div>
        {saveSearchOpen && (
          <form className="saved-search-form" onSubmit={handleSaveSearch}>
            <label><span>Give this search a name</span><input autoFocus maxLength="80" onChange={(event) => setSearchName(event.target.value)} required value={searchName} /></label>
            <div><button className="button button-primary" disabled={savingSearch || savedFeaturesLoading || !searchName.trim()} type="submit">{savingSearch ? 'Saving…' : 'Save alert'}</button><button className="saved-search-cancel" onClick={() => setSaveSearchOpen(false)} type="button">Cancel</button></div>
          </form>
        )}
        {loading ? (
          <ItemGridSkeleton className="browse-grid" />
        ) : error ? (
          <div className="data-message data-error" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshItems} type="button">Try again</button></div>
        ) : filteredItems.length > 0 ? (
          viewMode === 'map' ? (
            <div className="browse-map-view">
              {pinnedItems.length > 0 ? (
                <Suspense fallback={<div className="location-map-loading browse-map-loading" role="status">Loading map…</div>}>
                  <LocationMap items={pinnedItems} />
                </Suspense>
              ) : (
                <div className="empty-state browse-map-empty">
                  <span className="empty-state-icon"><MapIcon size={24} /></span>
                  <h2>No map pins in these results</h2>
                  <p>Switch to Grid to see all matching reports, or check back when reports include a location pin.</p>
                  <button className="button button-outline" onClick={() => setViewMode('grid')} type="button">Show grid</button>
                </div>
              )}
              {unpinnedCount > 0 && pinnedItems.length > 0 && (
                <p className="unpinned-map-note">{unpinnedCount} {unpinnedCount === 1 ? 'report has' : 'reports have'} no map pin and {unpinnedCount === 1 ? 'is' : 'are'} not shown.</p>
              )}
            </div>
          ) : (
            <div className="item-grid browse-grid">{filteredItems.map((item) => (
              <ItemCard
                distanceKm={nearEnabled && nearOrigin ? distanceFromOrigin(item, nearOrigin) : null}
                item={item}
                key={item.id}
              />
            ))}</div>
          )
        ) : (
          <div className="empty-state">
            <span className="empty-state-icon"><SlidersHorizontal size={24} /></span>
            <h2>No reports match those filters</h2>
            <p>Try a different search or reset your filters to see all community reports.</p>
            <button className="button button-outline" type="button" onClick={resetFilters}>Reset filters</button>
            <Link className="text-link" to="/report">Add a report <span>→</span></Link>
          </div>
        )}
      </section>
      </div>
    </>
  )
}

export default BrowsePage
