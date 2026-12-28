import { ArrowLeft, ArrowRight, CalendarDays, Heart, MapPin, MessageCircle, Share2, ShieldCheck } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import SaveItemButton from '../components/SaveItemButton.jsx'
import { DetailSkeleton } from '../components/Skeletons.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'
import { useRecentItems } from '../hooks/useRecentItems.js'
import { useToast } from '../hooks/useToast.js'
import { createClaim, fetchClaimForItemAndUser } from '../services/claimsService.js'
import { formatDate } from '../utils/format.js'
import { findPotentialMatches } from '../utils/matching.js'

const LocationMap = lazy(() => import('../components/LocationMap.jsx'))

function ItemDetailsPage() {
  const { itemId } = useParams()
  const location = useLocation()
  const toast = useToast()
  const { user } = useAuth()
  const { items, loading, error, refreshItems } = useItems()
  const { recordViewed } = useRecentItems()
  const item = items.find((entry) => entry.id === itemId)
  const viewedItemId = item?.id
  const isOwned = Boolean(user && item && user.id === item.userId)
  const [claimRefreshKey, setClaimRefreshKey] = useState(0)
  const claimKey = item && user ? `${item.id}:${user.id}:${claimRefreshKey}` : ''
  const [claimLookup, setClaimLookup] = useState(null)
  const [claimMessage, setClaimMessage] = useState('')
  const [claimSubmitting, setClaimSubmitting] = useState(false)
  const currentClaimLookup = claimLookup?.key === claimKey ? claimLookup : null
  const claim = currentClaimLookup?.claim || null
  const claimError = currentClaimLookup?.error || ''
  const claimLoading = Boolean(user && item && !isOwned && !currentClaimLookup)

  useEffect(() => {
    let active = true
    if (!user || !item || isOwned) return () => { active = false }
    fetchClaimForItemAndUser(item.id, user.id)
      .then((existingClaim) => {
        if (active) setClaimLookup({ key: claimKey, claim: existingClaim, error: '' })
      })
      .catch((lookupError) => {
        if (!active) return
        const message = lookupError?.message || 'Unable to check for an existing claim.'
        if (lookupError?.code === '42P01' || lookupError?.code === 'PGRST205' || message.toLowerCase().includes('claims')) {
          setClaimLookup({ key: claimKey, claim: null, error: `Claims are not set up yet. Run supabase/claims_schema.sql in your Supabase SQL Editor. (${message})` })
        } else {
          setClaimLookup({ key: claimKey, claim: null, error: message })
        }
      })
    return () => { active = false }
  }, [user, item, isOwned, claimKey, claimRefreshKey])

  useEffect(() => {
    if (viewedItemId) recordViewed(viewedItemId)
  }, [viewedItemId, recordViewed])

  async function handleClaimSubmit(event) {
    event.preventDefault()
    setClaimSubmitting(true)
    try {
      const createdClaim = await createClaim({ item, message: claimMessage, user })
      setClaimLookup({ key: claimKey, claim: createdClaim, error: '' })
      setClaimMessage('')
      toast.success('Your claim was sent to the report owner.')
    } catch (submitError) {
      const message = submitError?.message || 'Unable to submit your claim. Please try again.'
      setClaimLookup({ key: claimKey, claim: null, error: message })
      toast.error(message)
    } finally {
      setClaimSubmitting(false)
    }
  }

  async function handleShare() {
    const shareData = {
      title: item.title,
      text: `FoundIt report: ${item.title}`,
      url: window.location.href,
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        toast.success('Report shared.')
        return
      } catch (shareError) {
        if (shareError?.name === 'AbortError') return
        console.warn('Native sharing is unavailable; trying the clipboard instead.', shareError)
      }
    }

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is not available.')
      await navigator.clipboard.writeText(shareData.url)
      toast.success('Report link copied to clipboard.')
    } catch (clipboardError) {
      console.error('Unable to share or copy this FoundIt report.', clipboardError)
      toast.error('Could not share the report. Copy its address from your browser to share it.')
    }
  }

  if (loading) {
    return <><title>Loading report — FoundIt</title><DetailSkeleton /></>
  }

  if (error) {
    return (
      <>
      <title>Report unavailable — FoundIt</title>
      <section className="container not-found-state">
        <span className="empty-state-icon">!</span><h1>Reports couldn’t load</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={refreshItems} type="button">Try again <ArrowRight size={16} /></button>
      </section>
      </>
    )
  }

  if (!item) {
    return (
      <>
      <title>Report not found — FoundIt</title>
      <section className="container not-found-state">
        <span className="empty-state-icon">?</span><h1>This report wandered off</h1>
        <p>We couldn’t find that item. It may have been removed or the link may be out of date.</p>
        <Link className="button button-primary" to="/browse">Browse all reports <ArrowRight size={16} /></Link>
      </section>
      </>
    )
  }

  const relatedItems = items
    .filter((entry) => entry.id !== item.id)
    .sort((first, second) => Number(second.category === item.category) - Number(first.category === item.category))
    .slice(0, 3)
  const itemMatches = findPotentialMatches([item], items).slice(0, 3)

  return (
    <>
    <title>{item.title} — FoundIt</title>
    <div className="detail-page">
      <div className="container detail-container">
        <div className="breadcrumb detail-breadcrumb"><Link to="/browse"><ArrowLeft size={14} /> Back to reports</Link><span>/</span><span>{item.category}</span></div>
        <section className="detail-layout">
          <div className="detail-image-frame">
            <img src={item.image || '/item-placeholder.svg'} alt={item.title} onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} />
            <div className="detail-image-label"><StatusBadge isResolved={item.isResolved} status={item.status} /><span>Report #{item.id.toUpperCase()}</span></div>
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
            <section className="contact-claim-box" aria-label="Contact the report owner">
              {isOwned ? (
                <div className="contact-note">
                  <ShieldCheck size={17} /><p><strong>This is your report.</strong> Review messages and manage claims from your Dashboard.</p>
                  <Link className="text-link" to="/dashboard?tab=incoming">Manage claims in Dashboard <ArrowRight size={15} /></Link>
                </div>
              ) : !user ? (
                <div className="contact-note">
                  <MessageCircle size={17} /><p><strong>Have information about this item?</strong> Sign in to safely contact the reporter.</p>
                  <Link className="text-link" to="/auth" state={{ from: location }}>Sign in to contact reporter <ArrowRight size={15} /></Link>
                </div>
              ) : claim ? (
                <div className="contact-note">
                  <MessageCircle size={17} /><div><p><strong>You’ve contacted the reporter.</strong></p><span className={`claim-status claim-status-${claim.status}`}>{claim.status}</span></div>
                  <Link className="text-link" to={`/dashboard?tab=sent&claim=${encodeURIComponent(claim.id)}`}>View thread in Dashboard <ArrowRight size={15} /></Link>
                </div>
              ) : (
                <form className="claim-form" onSubmit={handleClaimSubmit}>
                  <div className="claim-form-heading"><MessageCircle size={17} /><div><strong>{item.status === 'found' ? 'Think this item is yours?' : 'Have a lead about this item?'}</strong><p>Share identifying details privately with the reporter.</p></div></div>
                  {claimError && <p className="claim-error" role="alert">{claimError}</p>}
                  {claimLoading ? <p className="claim-loading" role="status">Checking your claims…</p> : (
                    <>
                      <label className="form-field">
                        <span>Message the reporter</span>
                        <textarea maxLength={1000} onChange={(event) => setClaimMessage(event.target.value)} placeholder="Include details only the owner or someone with useful information would know." required rows="3" value={claimMessage} />
                        <small>{claimMessage.length}/1,000 characters</small>
                      </label>
                      {item.isResolved && <p className="claim-loading">This report has been resolved, so new claims are closed.</p>}
                      <button className="button button-primary" disabled={item.isResolved || claimSubmitting || claimLoading} type="submit"><MessageCircle size={16} />{claimSubmitting ? 'Sending…' : 'Send claim'}</button>
                    </>
                  )}
                  {claimError && !claimLoading && <button className="claim-retry" onClick={() => setClaimRefreshKey((key) => key + 1)} type="button">Check again</button>}
                </form>
              )}
            </section>
            <div className="detail-actions">
              <SaveItemButton className="button button-outline" itemId={item.id} itemTitle={item.title} showLabel />
              <Link className="button button-outline" to="/report"><Heart size={17} /> Report a match</Link>
              <button className="button button-outline" onClick={handleShare} type="button"><Share2 size={17} /> Share</button>
            </div>
            <aside className="safe-recovery-card" aria-label="Safe recovery tips">
              <div className="safe-recovery-heading"><ShieldCheck size={17} /><strong>Safe recovery tips</strong></div>
              <ul>
                <li>Arrange handoffs in a busy, public place.</li>
                <li>Ask for a private proof detail, such as a hidden mark or contents.</li>
                <li>Never share passwords, verification codes, or payment details.</li>
              </ul>
            </aside>
            {isOwned && <Link className="text-link" to={`/report?edit=${encodeURIComponent(item.id)}`}>Edit your report <ArrowRight size={15} /></Link>}
          </div>
        </section>
        {item.latitude != null && item.longitude != null && (
          <section className="item-location-map-section">
            <div className="section-heading">
              <div><span className="eyebrow">Approximate location</span><h2>Where it was reported</h2></div>
            </div>
            <Suspense fallback={<div className="location-map-loading" role="status">Loading map…</div>}>
              <LocationMap items={[item]} />
            </Suspense>
          </section>
        )}
        {itemMatches.length > 0 && (
          <section className="related-section">
            <div className="section-heading"><div><span className="eyebrow">Worth a closer look</span><h2>Possible matches</h2><p>Based on item details, location, and date.</p></div></div>
            <div className="item-grid related-grid">{itemMatches.map((match) => <ItemCard item={match.item} key={match.item.id} match={match} />)}</div>
          </section>
        )}
        {relatedItems.length > 0 && (
          <section className="related-section">
            <div className="section-heading"><div><span className="eyebrow">Keep looking</span><h2>More {item.category.toLowerCase()}</h2></div><Link className="text-link" to={`/browse?category=${encodeURIComponent(item.category)}`}>See all reports <ArrowRight size={15} /></Link></div>
            <div className="item-grid related-grid">{relatedItems.map((entry) => <ItemCard key={entry.id} item={entry} />)}</div>
          </section>
        )}
      </div>
    </div>
    </>
  )
}

export default ItemDetailsPage
