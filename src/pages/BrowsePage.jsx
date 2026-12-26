import { ArrowDownWideNarrow, MapPin, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { categories } from '../data/items.js'
import { useItems } from '../hooks/useItems.js'
import { filterItems } from '../utils/format.js'

function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [location, setLocation] = useState('')
  const { items, loading, error, refreshItems } = useItems()
  const query = searchParams.get('q') || ''
  const status = searchParams.get('status') || 'all'
  const category = searchParams.get('category') || 'All items'
  const filteredItems = useMemo(
    () => filterItems(items, { query, status, category, location }),
    [items, query, status, category, location],
  )

  function updateFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams)
    if (!value || value === 'all' || value === 'All items') nextParams.delete(key)
    else nextParams.set(key, value)
    setSearchParams(nextParams, { replace: true })
  }

  return (
    <div className="browse-page">
      <section className="browse-heading">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>Browse items</span></div>
          <div className="browse-heading-row">
            <div><span className="eyebrow">The community board</span><h1>Find it out there.</h1><p>Every report is a little chance to bring something back.</p></div>
            <span className="browse-count"><strong>{filteredItems.length.toString().padStart(2, '0')}</strong><span>reports<br />to explore</span></span>
          </div>
        </div>
      </section>
      <section className="container browse-content">
        <div className="browse-search-area">
          <SearchBar compact value={query} onSearch={(value) => updateFilter('q', value)} />
          <div className="browse-search-meta"><span><Sparkles size={14} /> Search by item, place, color or brand</span><Link to="/report">Can’t find it? Report it <span>→</span></Link></div>
        </div>
        <div className="browse-controls">
          <div className="filter-tabs" role="group" aria-label="Filter by report status">
            {[['all', 'Everything'], ['lost', 'Lost'], ['found', 'Found']].map(([value, label]) => (
              <button aria-pressed={status === value} className={`filter-tab${status === value ? ' selected' : ''}`} key={value} onClick={() => updateFilter('status', value)} type="button">{label}</button>
            ))}
          </div>
          <div className="browse-filter-label"><SlidersHorizontal size={15} /> <span>Filter by</span></div>
          <label className="select-filter"><span className="sr-only">Category</span><ArrowDownWideNarrow size={15} /><select value={category} onChange={(event) => updateFilter('category', event.target.value)}>{categories.map((value) => <option key={value} value={value}>{value === 'All items' ? 'All categories' : value}</option>)}</select></label>
          <label className="location-filter"><MapPin size={15} /><span className="sr-only">Filter by location</span><input placeholder="Anywhere in Nepal" value={location} onChange={(event) => setLocation(event.target.value)} /></label>
        </div>
        <div className="browse-results-bar"><span>Showing <strong>{filteredItems.length} {filteredItems.length === 1 ? 'report' : 'reports'}</strong></span><span className="results-local"><span className="live-dot" /> Community reports from Nepal</span></div>
        {loading ? (
          <p className="data-message" role="status">Loading reports…</p>
        ) : error ? (
          <div className="data-message data-error" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshItems} type="button">Try again</button></div>
        ) : filteredItems.length > 0 ? (
          <div className="item-grid browse-grid">{filteredItems.map((item) => <ItemCard item={item} key={item.id} />)}</div>
        ) : (
          <div className="empty-state">
            <span className="empty-state-icon"><SlidersHorizontal size={24} /></span>
            <h2>No reports found just yet</h2>
            <p>Try another search or location. The right match might be just around the corner.</p>
            <button className="button button-outline" type="button" onClick={() => { setLocation(''); setSearchParams({}) }}>Clear filters</button>
            <Link className="text-link" to="/report">Add a report <span>→</span></Link>
          </div>
        )}
      </section>
    </div>
  )
}

export default BrowsePage
