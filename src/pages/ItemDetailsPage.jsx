import { ArrowLeft, ArrowRight, CalendarDays, Check, Heart, MapPin, MessageCircle, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useItems } from '../hooks/useItems.js'
import { formatDate } from '../utils/format.js'

function ItemDetailsPage() {
  const { itemId } = useParams()
  const { items, myItems, loading, error, refreshItems } = useItems()
  const item = items.find((entry) => entry.id === itemId)
  const [contactOpen, setContactOpen] = useState(false)
  const isOwned = myItems.some((entry) => entry.id === itemId)

  if (loading) {
    return <section className="container not-found-state" role="status"><p>Loading this report…</p></section>
  }

  if (error) {
    return (
      <section className="container not-found-state">
        <span className="empty-state-icon">!</span><h1>Reports couldn’t load</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={refreshItems} type="button">Try again <ArrowRight size={16} /></button>
      </section>
    )
  }

  if (!item) {
    return (
      <section className="container not-found-state">
        <span className="empty-state-icon">?</span><h1>This report wandered off</h1>
        <p>We couldn’t find that item. It may have been removed or the link may be out of date.</p>
        <Link className="button button-primary" to="/browse">Browse all reports <ArrowRight size={16} /></Link>
      </section>
    )
  }

  const relatedItems = items
    .filter((entry) => entry.id !== item.id)
    .sort((first, second) => Number(second.category === item.category) - Number(first.category === item.category))
    .slice(0, 3)

  return (
    <div className="detail-page">
      <div className="container detail-container">
        <div className="breadcrumb detail-breadcrumb"><Link to="/browse"><ArrowLeft size={14} /> Back to reports</Link><span>/</span><span>{item.category}</span></div>
        <section className="detail-layout">
          <div className="detail-image-frame">
            <img src={item.image || '/item-placeholder.svg'} alt={item.title} onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} />
            <div className="detail-image-label"><StatusBadge status={item.status} /><span>Report #{item.id.toUpperCase()}</span></div>
          </div>
          <div className="detail-information">
            <div className="detail-kicker">{item.category}<span className="detail-kicker-dot" /> {item.color}</div>
            <h1>{item.title}</h1>
            <div className="detail-facts">
              <span><MapPin size={16} />{item.location}</span>
              <span><CalendarDays size={16} />{formatDate(item.date)}</span>
            </div>
            <div className="detail-divider" />
            <h2>About this item</h2>
            <p className="detail-description">{item.description}</p>
            <dl className="item-specs">
              <div><dt>Category</dt><dd>{item.category}</dd></div>
              <div><dt>Color</dt><dd>{item.color}</dd></div>
              {item.brand && <div><dt>Brand</dt><dd>{item.brand}</dd></div>}
              <div><dt>Last seen / found</dt><dd>{item.location}</dd></div>
            </dl>
            <div className="reporter-card">
              <span className="avatar reporter-avatar">{item.initials}</span>
              <span className="reporter-copy"><small>Shared by</small><strong>{item.reporter}</strong></span>
              <span className="reporter-date">{item.timeAgo}</span>
            </div>
            {contactOpen && (
              <div className="contact-note" role="status">
                <Check size={17} /><p><strong>Thanks for looking out.</strong> Direct messaging isn’t part of this local demo. Please don’t share personal details publicly.</p>
              </div>
            )}
            <div className="detail-actions">
              <button aria-expanded={contactOpen} className="button button-primary" onClick={() => setContactOpen((open) => !open)} type="button"><MessageCircle size={17} />{contactOpen ? 'Hide note' : item.status === 'found' ? 'I think it’s mine' : 'I may have seen this'}</button>
              <Link className="button button-outline" to="/report"><Heart size={17} /> Report a match</Link>
            </div>
            <p className="safety-note"><ShieldCheck size={15} /> Meet in a public place and keep personal details private.</p>
            {isOwned && <Link className="text-link" to={`/report?edit=${encodeURIComponent(item.id)}`}>Edit your report <ArrowRight size={15} /></Link>}
          </div>
        </section>
        {relatedItems.length > 0 && (
          <section className="related-section">
            <div className="section-heading"><div><span className="eyebrow">Keep looking</span><h2>More {item.category.toLowerCase()}</h2></div><Link className="text-link" to={`/browse?category=${encodeURIComponent(item.category)}`}>See all reports <ArrowRight size={15} /></Link></div>
            <div className="item-grid related-grid">{relatedItems.map((entry) => <ItemCard key={entry.id} item={entry} />)}</div>
          </section>
        )}
      </div>
    </div>
  )
}

export default ItemDetailsPage
