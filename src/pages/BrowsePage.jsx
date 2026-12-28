import { BookmarkPlus, Grid2X2, Map as MapIcon, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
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
]

const filterDefaults = {
  q: '',
  status: 'all',
  category: 'all',
  hideResolved: 'false',
  sort: 'newest',
}

const categoryOptions = categories.filter((category) => category !== 'All items')

function getItemTimestamp(item) {
  const timestamp = new Date(item.createdAt || `${item.date}T12:00:00`).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function hasMapCoordinates(item) {
  return item.latitude != null &&
    item.longitude != null &&
    Number.isFinite(Number(item.latitude)) &&
    Number.isFinite(Number(item.longitude))
}

function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const [viewMode, setViewMode] = useState('grid')
  const [saveSearchOpen, setSaveSearchOpen] = useState(false)
  const [searchName, setSearchName] = useState('')
  const [savingSearch, setSavingSearch] = useState(false)
  const { items, loading, error, refreshItems } = useItems()
  const { user } = useAuth()
  const { createSavedSearch, loading: savedFeaturesLoading } = useSavedFeatures()
  const toast = useToast()
  const query = searchParams.get('q') || ''
  const statusValue = searchParams.get('status')
  const status = statuses.some(([value]) => value === statusValue) ? statusValue : 'all'
  const categoryValue = searchParams.get('category')
  const category = categoryOptions.includes(categoryValue) ? categoryValue : 'all'
  const hideResolved = searchParams.get('hideResolved') === 'true'
  const sortValue = searchParams.get('sort')
  const sort = sortOptions.some(([value]) => value === sortValue) ? sortValue : 'newest'

  const filteredItems = useMemo(() => {
    const matches = filterItems(items, {
      query,
      status,
      category: category === 'all' ? 'All items' : category,
    }).filter((item) => !hideResolved || !item.isResolved)

    return matches.sort((first, second) => {
      if (sort === 'title') return first.title.localeCompare(second.title, undefined, { sensitivity: 'base' })
      const dateDifference = getItemTimestamp(second) - getItemTimestamp(first)
      return sort === 'oldest' ? -dateDifference : dateDifference
    })
  }, [items, query, status, category, hideResolved, sort])

  const pinnedItems = useMemo(() => filteredItems.filter(hasMapCoordinates), [filteredItems])
  const unpinnedCount = filteredItems.length - pinnedItems.length
  const hasActiveFilters = Boolean(
    query.trim() || status !== 'all' || category !== 'all' || hideResolved || sort !== 'newest',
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
    Object.keys(filterDefaults).forEach((key) => nextParams.delete(key))
    setSearchParams(nextParams, { replace: true })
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
        <div className="browse-filter-bar">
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
              {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="browse-resolved-toggle">
            <input
              aria-label="Hide resolved reports"
              checked={hideResolved}
              onChange={(event) => updateFilter('hideResolved', event.target.checked ? 'true' : 'false')}
              type="checkbox"
            />
            <span>Hide resolved</span>
          </label>
        </div>
        <div className="browse-search-meta">
          <span><Sparkles size={14} /> Search by title, description, place, color, or brand</span>
          <Link to="/report">Can’t find it? Report it <span>→</span></Link>
        </div>
        <div className="browse-results-bar">
          <span aria-live="polite">
            Showing <strong>{filteredItems.length} of {items.length} {items.length === 1 ? 'report' : 'reports'}</strong>
          </span>
          <div className="browse-results-actions">
            <div aria-label="Results view" className="browse-view-toggle" role="group">
              <button aria-pressed={viewMode === 'grid'} className={viewMode === 'grid' ? 'selected' : ''} onClick={() => setViewMode('grid')} type="button"><Grid2X2 size={14} /> Grid</button>
              <button aria-pressed={viewMode === 'map'} className={viewMode === 'map' ? 'selected' : ''} onClick={() => setViewMode('map')} type="button"><MapIcon size={14} /> Map</button>
            </div>
            {canSaveSearch && !saveSearchOpen && (user ? (
              <button className="browse-save-search" disabled={savingSearch || savedFeaturesLoading} onClick={openSaveSearch} type="button"><BookmarkPlus size={14} /> Save search</button>
            ) : (
              <Link className="browse-save-search" to="/auth" state={{ from: location }}><BookmarkPlus size={14} /> Sign in to save</Link>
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
            <div className="item-grid browse-grid">{filteredItems.map((item) => <ItemCard item={item} key={item.id} />)}</div>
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
