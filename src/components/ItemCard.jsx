import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import MatchConfidence from './MatchConfidence.jsx'
import SaveItemButton from './SaveItemButton.jsx'
import { formatDate } from '../utils/format.js'

function ItemCard({ item, match, distanceKm = null }) {
  return (
    <article className="item-card">
      <Link className="item-card-image-link" to={`/item/${item.id}`} aria-label={`View ${item.title}`}>
        <img className="item-card-image" src={item.image || '/item-placeholder.svg'} alt={item.title} loading="lazy" onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} />
        <span className={`status-pill status-${item.isResolved ? 'resolved' : item.status}`}>{item.isResolved ? 'Resolved' : item.status === 'lost' ? 'Lost' : 'Found'}</span>
        <span className="card-arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
      </Link>
      <SaveItemButton className="item-card-save" itemId={item.id} itemTitle={item.title} />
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
