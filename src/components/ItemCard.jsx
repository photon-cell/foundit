import { ArrowUpRight, MapPin, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import MatchConfidence from './MatchConfidence.jsx'
import SaveItemButton from './SaveItemButton.jsx'
import { useToast } from '../hooks/useToast.js'
import { formatDate } from '../utils/format.js'

function ItemCard({ item, match, distanceKm = null }) {
  const toast = useToast()

  async function shareItem() {
    const url = `${window.location.origin}/item/${encodeURIComponent(item.id)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, text: `FoundIt report: ${item.title}`, url })
        toast.success('Report shared.')
        return
      }
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is not available.')
      await navigator.clipboard.writeText(url)
      toast.success('Report link copied to clipboard.')
    } catch (shareError) {
      if (shareError?.name === 'AbortError') return
      console.error('Unable to share this FoundIt report.', shareError)
      toast.error('Could not share the report. Copy its address from your browser to share it.')
    }
  }

  return (
    <article className="item-card">
      <Link className="item-card-image-link" to={`/item/${item.id}`} aria-label={`View ${item.title}`}>
        <img className="item-card-image" src={item.image || '/item-placeholder.svg'} alt={item.title} loading="lazy" onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} />
        <span className={`status-pill status-${item.isResolved ? 'resolved' : item.status}`}>{item.isResolved ? 'Resolved' : item.status === 'lost' ? 'Lost' : 'Found'}</span>
        <span className="card-arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
      </Link>
      <SaveItemButton className="item-card-save" itemId={item.id} itemTitle={item.title} />
      <button
        aria-label={`Share ${item.title}`}
        className="save-item-button item-card-share"
        onClick={shareItem}
        type="button"
      >
        <Share2 aria-hidden="true" size={16} />
      </button>
      <div className="item-card-body">
        <div className="item-card-meta"><span>{item.category}</span><span>{formatDate(item.date)}</span></div>
        <h3><Link to={`/item/${item.id}`}>{item.title}</Link></h3>
        <p className="item-location"><MapPin size={14} />{item.location}</p>
        {Number.isFinite(distanceKm) && <small className="item-distance">{distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`}</small>}
        <div className="item-card-reporter">
          <span className="avatar avatar-small">{item.initials}</span>
          <span>Shared by <strong>{item.reporter}</strong></span>
        </div>
        {match && <MatchConfidence match={match} />}
      </div>
    </article>
  )
}

export default ItemCard
