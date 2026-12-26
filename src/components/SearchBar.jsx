import { ArrowRight, Search } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function SearchBar({ initialValue = '', value, compact = false, onSearch }) {
  const [internalQuery, setInternalQuery] = useState(initialValue)
  const query = value ?? internalQuery
  const navigate = useNavigate()

  function submitSearch(event) {
    event.preventDefault()
    if (onSearch) {
      onSearch(query)
      return
    }
    navigate(`/browse${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)
  }

  return (
    <form className={`search-bar${compact ? ' search-bar-compact' : ''}`} onSubmit={submitSearch} role="search">
      <Search size={19} aria-hidden="true" />
      <label className="sr-only" htmlFor={compact ? 'browse-search' : 'home-search'}>Search items or places</label>
      <input
        id={compact ? 'browse-search' : 'home-search'}
        type="search"
        placeholder="Try “black backpack” or “Patan”"
        value={query}
        onChange={(event) => {
          if (value === undefined) setInternalQuery(event.target.value)
          if (onSearch) onSearch(event.target.value)
        }}
      />
      <button className="search-submit" type="submit">
        {compact ? <Search size={17} /> : <>Search <ArrowRight size={16} /></>}
      </button>
    </form>
  )
}

export default SearchBar
