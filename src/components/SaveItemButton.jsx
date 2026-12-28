import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { useSavedFeatures } from '../hooks/useSavedFeatures.js'
import { useToast } from '../hooks/useToast.js'

function SaveItemButton({ itemId, itemTitle, className = '', showLabel = false }) {
  const { user } = useAuth()
  const location = useLocation()
  const toast = useToast()
  const { savedItemIds, loading, toggleSavedItem } = useSavedFeatures()
  const [saving, setSaving] = useState(false)
  const isSaved = savedItemIds.includes(itemId)
  const label = isSaved ? `Remove ${itemTitle} from saved reports` : `Save ${itemTitle}`
  const classes = `save-item-button${className ? ` ${className}` : ''}`

  if (!user) {
    return (
      <Link
        aria-label={`Sign in to save ${itemTitle}`}
        className={classes}
        title={`Sign in to save ${itemTitle}`}
        to="/auth"
        state={{ from: location }}
      >
        <Bookmark aria-hidden="true" size={17} />
        {showLabel && <span>Save report</span>}
      </Link>
    )
  }

  async function handleToggle() {
    setSaving(true)
    try {
      const saved = await toggleSavedItem(itemId)
      toast.success(saved ? 'Report added to your saved list.' : 'Report removed from your saved list.')
    } catch (error) {
      toast.error(error?.message || 'Unable to update your saved reports.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <button
      aria-label={label}
      aria-pressed={isSaved}
      className={classes}
      disabled={loading || saving}
      onClick={handleToggle}
      title={label}
      type="button"
    >
      {isSaved
        ? <BookmarkCheck aria-hidden="true" size={17} />
        : <Bookmark aria-hidden="true" size={17} />}
      {showLabel && <span>{isSaved ? 'Saved' : 'Save report'}</span>}
    </button>
  )
}

export default SaveItemButton
