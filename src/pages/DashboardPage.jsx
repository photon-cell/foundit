import { ArrowRight, Bell, BookmarkCheck, Check, ChevronRight, CircleHelp, Clock3, Heart, MapPin, Pencil, Plus, RotateCcw, Search, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import MatchConfidence from '../components/MatchConfidence.jsx'
import { DashboardSkeleton } from '../components/Skeletons.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'
import { useRecentItems } from '../hooks/useRecentItems.js'
import { useSavedFeatures } from '../hooks/useSavedFeatures.js'
import { useToast } from '../hooks/useToast.js'
import { formatDate } from '../utils/format.js'
import { findPotentialMatches } from '../utils/matching.js'
import { buildSavedSearchUrl } from '../utils/savedFeatures.js'

function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const { items, myItems, loading, error, refreshItems, deleteItem, toggleResolved } = useItems()
  const { savedItemIds, savedSearches, loading: savedFeaturesLoading, error: savedFeaturesError, removeSavedSearch } = useSavedFeatures()
  const { recentItemIds, error: recentItemsError } = useRecentItems()
  const matches = findPotentialMatches(myItems, items)
  const savedReports = savedItemIds.map((id) => items.find((item) => item.id === id)).filter(Boolean)
  const recentlyViewed = recentItemIds.map((id) => items.find((item) => item.id === id)).filter(Boolean)
  const resolvedCount = myItems.filter((item) => item.isResolved).length
  const fullName = user.user_metadata?.full_name || 'Community member'
  const firstName = fullName.split(/\s+/)[0]
  const initials = fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const avatarColors = { violet: '#9b7bff', blue: '#60a5fa', teal: '#34d399', rose: '#fb7185', amber: '#fbbf24' }
  const avatarStyle = { '--profile-avatar-color': avatarColors[user.user_metadata?.avatar_color] || avatarColors.violet }
  async function handleDelete(item) {
    if (window.confirm(`Delete the report for “${item.title}”? This cannot be undone.`)) {
      try {
        const deleted = await deleteItem(item)
        if (deleted) toast.success('Report deleted.')
        else toast.error('Could not delete this report. Check the error details and try again.')
      } catch (deleteError) {
        toast.error(deleteError?.message || 'Could not delete this report.')
      }
    }
  }

  async function handleToggleResolved(item) {
    try {
      const updated = await toggleResolved(item.id)
      if (updated) toast.success(item.isResolved ? 'Report reopened.' : 'Report marked resolved.')
      else toast.error('Could not update this report. Check the error details and try again.')
    } catch (updateError) {
      toast.error(updateError?.message || 'Could not update this report.')
    }
  }

  async function handleRemoveSavedSearch(search) {
    try {
      await removeSavedSearch(search.id)
      toast.success(`“${search.name}” alert removed.`)
    } catch (removeError) {
      toast.error(removeError?.message || 'Unable to remove this saved search.')
    }
  }

  function getSavedSearchSummary(filters) {
    return [
      filters.q ? `“${filters.q}”` : '',
      filters.category && filters.category !== 'all' ? filters.category : '',
      filters.status && filters.status !== 'all' ? filters.status : '',
      filters.hideResolved ? 'Hide resolved' : '',
    ].filter(Boolean).join(' · ') || 'All reports'
  }

  if (loading) {
    return <><title>Dashboard — FoundIt</title><DashboardSkeleton /></>
  }

  if (error && items.length === 0) {
    return (
      <>
      <title>Dashboard unavailable — FoundIt</title>
      <section className="container not-found-state">
        <span className="empty-state-icon">!</span><h1>Your dashboard couldn’t load</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={refreshItems} type="button">Try again <ArrowRight size={16} /></button>
      </section>
      </>
    )
  }

  return (
    <>
    <title>Dashboard — FoundIt</title>
    <div className="dashboard-page">
      <div className="container dashboard-container">
        <div className="dashboard-topline"><div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>My dashboard</span></div><span className="dashboard-demo-label"><span className="live-dot" /> Signed in</span></div>
        <section className="dashboard-welcome">
          <div className="dashboard-profile">
            <span className="avatar profile-avatar profile-custom-avatar" style={avatarStyle}>{initials}</span>
            <div><span className="eyebrow">Your community corner</span><h1>Welcome, {firstName}.</h1><p>Thank you for looking out for your community.</p></div>
          </div>
          <Link className="button button-primary" to="/report"><Plus size={17} /> New report</Link>
        </section>
        {error && <div className="data-message data-error" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshItems} type="button">Reload reports</button></div>}
        <div className="dashboard-grid">
          <section className="dashboard-main">
            <div className="dashboard-stats">
              <article className="dashboard-stat"><span className="stat-icon stat-purple"><Heart size={17} /></span><span className="stat-label">My reports</span><strong>{myItems.length.toString().padStart(2, '0')}</strong><small>shared with the community</small></article>
              <article className="dashboard-stat"><span className="stat-icon stat-blue"><Sparkles size={17} /></span><span className="stat-label">Potential matches</span><strong>{matches.length.toString().padStart(2, '0')}</strong><small>promising opposite-status leads</small></article>
              <article className="dashboard-stat"><span className="stat-icon stat-green"><Check size={17} /></span><span className="stat-label">Good deeds</span><strong>{resolvedCount.toString().padStart(2, '0')}</strong><small>your resolved reports</small></article>
            </div>

            <section className="dashboard-section">
              <div className="dashboard-section-heading"><div><span className="eyebrow">Your community posts</span><h2>My reports <span className="heading-count">{myItems.length.toString().padStart(2, '0')}</span></h2></div></div>
              {myItems.length ? (
                <div className="my-reports-list">
                  {myItems.map((item) => {
                    const workflowStatus = item.isResolved ? 'Resolved' : item.workflowStatus || 'Looking for matches'
                    return (
                      <article className="my-report-card" key={item.id}>
                        <Link className="my-report-thumb" to={`/item/${encodeURIComponent(item.id)}`}><img src={item.image} alt="" onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} /></Link>
                        <div className="my-report-copy"><div className="item-card-meta"><span>{item.category}</span><span className={`mini-state mini-${item.status}`}>{item.status}</span><span>{formatDate(item.date)}</span></div><h3><Link to={`/item/${encodeURIComponent(item.id)}`}>{item.title}</Link></h3><p><MapPin size={13} />{item.location}</p></div>
                        <div className="my-report-status">
                          <span className={`report-state${item.isResolved ? ' state-active' : ''}`}><span />{workflowStatus}</span>
                          <small>{item.updatedAt ? `Updated ${new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(item.updatedAt))}` : 'Recently updated'}</small>
                          <div className="my-report-actions">
                            <button type="button" onClick={() => handleToggleResolved(item)} title={item.isResolved ? 'Reopen report' : 'Mark resolved'} aria-label={item.isResolved ? `Reopen ${item.title}` : `Mark ${item.title} resolved`}><RotateCcw size={13} />{item.isResolved ? 'Reopen' : 'Resolve'}</button>
                            <Link to={`/report?edit=${encodeURIComponent(item.id)}`} aria-label={`Edit ${item.title}`}><Pencil size={13} />Edit</Link>
                            <button className="delete-report-button" type="button" onClick={() => handleDelete(item)} aria-label={`Delete ${item.title}`}><Trash2 size={13} />Delete</button>
                          </div>
                        </div>
                        <Link className="report-chevron" to={`/item/${encodeURIComponent(item.id)}`} aria-label={`View ${item.title}`}><ChevronRight size={18} /></Link>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="empty-state dashboard-empty"><span className="empty-state-icon"><Heart size={22} /></span><h2>No reports yet</h2><p>Your reports will appear here once you share one with the community.</p><Link className="button button-primary" to="/report">Create a report <ArrowRight size={15} /></Link></div>
              )}
              <Link className="dashboard-browse-link" to="/browse">Explore more community reports <ArrowRight size={15} /></Link>
            </section>

            <section className="dashboard-section dashboard-library">
              <div className="dashboard-section-heading"><div><span className="eyebrow">Your personal library</span><h2>Saved &amp; recently viewed</h2></div></div>
              {savedFeaturesError && <p className="data-message data-error" role="alert">{savedFeaturesError}</p>}
              <div className="dashboard-library-grid">
                <section className="dashboard-library-group">
                  <h3><BookmarkCheck size={16} /> Saved reports <span className="heading-count">{savedReports.length}</span></h3>
                  {savedFeaturesLoading ? <p className="dashboard-library-empty" role="status">Loading saved reports…</p> : savedReports.length ? (
                    <div className="item-grid dashboard-library-items">{savedReports.map((item) => <ItemCard item={item} key={item.id} />)}</div>
                  ) : (
                    <div className="dashboard-library-empty"><p>Save reports you want to come back to.</p><Link className="text-link" to="/browse">Explore reports <ArrowRight size={14} /></Link></div>
                  )}
                </section>
                <section className="dashboard-library-group">
                  <h3><Clock3 size={16} /> Recently viewed <span className="heading-count">{recentlyViewed.length}</span></h3>
                  {recentItemsError && <p className="dashboard-library-error" role="alert">{recentItemsError}</p>}
                  {recentlyViewed.length ? (
                    <div className="dashboard-recent-list">
                      {recentlyViewed.map((item) => (
                        <Link className="dashboard-recent-row" key={item.id} to={`/item/${encodeURIComponent(item.id)}`}>
                          <img alt="" onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} src={item.image} />
                          <span><strong>{item.title}</strong><small>{item.status} · {item.location}</small></span>
                          <ChevronRight aria-hidden="true" size={16} />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="dashboard-library-empty"><p>Reports you open will show up here on this device.</p><Link className="text-link" to="/browse">Browse reports <ArrowRight size={14} /></Link></div>
                  )}
                </section>
              </div>
              <section className="dashboard-saved-searches">
                <div className="dashboard-section-heading"><div><span className="eyebrow">Stay in the loop</span><h3><Search size={16} /> Saved search alerts</h3></div><Link className="text-link" to="/browse">Create a search <ArrowRight size={14} /></Link></div>
                {savedFeaturesLoading ? <p className="dashboard-library-empty" role="status">Loading saved searches…</p> : savedSearches.length ? (
                  <div className="dashboard-saved-search-list">
                    {savedSearches.map((search) => (
                      <div className="dashboard-saved-search" key={search.id}>
                        <Link to={buildSavedSearchUrl(search.filters)}><strong>{search.name}</strong><small>{getSavedSearchSummary(search.filters)}</small></Link>
                        <button aria-label={`Remove ${search.name} alert`} onClick={() => handleRemoveSavedSearch(search)} title="Remove saved search" type="button"><Trash2 size={15} /></button>
                      </div>
                    ))}
                  </div>
                ) : <p className="dashboard-library-empty">Save a filtered search from Browse to get an in-app alert for matching new reports.</p>}
              </section>
            </section>

            <section className="dashboard-section dashboard-messages-summary"><div><span className="eyebrow">Private conversations</span><h2>Messages</h2><p>Review incoming claims and continue conversations with report owners.</p></div><Link className="button button-outline" to="/messages">Open messages <ArrowRight size={15} /></Link></section>
            <section className="dashboard-section match-section">
              <div className="dashboard-section-heading"><div><span className="eyebrow">A little something caught our eye</span><h2>Potential matches</h2></div>{matches.length > 0 && <span className="match-badge"><Sparkles size={13} /> {matches.length} {matches.length === 1 ? 'match' : 'matches'}</span>}</div>
              {matches.length ? (
                <div className="potential-matches-list">
                  {matches.slice(0, 3).map((match) => (
                    <article className="match-card" key={`${match.userItem.id}-${match.item.id}`}>
                      <div className="match-card-image"><img src={match.item.image} alt={match.item.title} onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} /><span className="match-score">{match.score}% match</span></div>
                      <div className="match-card-copy"><span className="match-overline"><Sparkles size={13} /> For your {match.userItem.title.toLowerCase()}</span><h3>{match.item.title}</h3><p><MapPin size={14} />{match.item.location}</p><MatchConfidence match={match} /><Link className="text-link" to={`/item/${encodeURIComponent(match.item.id)}`}>Take a closer look <ArrowRight size={15} /></Link></div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state match-empty"><span className="empty-state-icon"><Sparkles size={22} /></span><h2>No promising matches yet</h2><p>We’ll suggest opposite-status reports in the same category as your unresolved reports.</p></div>
              )}
              <p className="match-disclaimer"><CircleHelp size={14} /> Matches are calculated from category, details, color, brand, and location.</p>
            </section>
          </section>

          <aside className="dashboard-sidebar">
            <div className="profile-card">
              <div className="profile-card-top"><span className="avatar profile-avatar profile-custom-avatar" style={avatarStyle}>{initials}</span><span className="profile-online"><span /> Active member</span></div>
              <h2>{fullName}</h2><p>Your account details stay private.</p>
              <div className="profile-location"><MapPin size={15} /> FoundIt community</div>
              <div className="profile-card-footer"><span><Heart size={14} /> Community helper</span><Link className="text-link" to="/profile">Edit profile</Link></div>
            </div>
            <div className="dashboard-tip-card"><span className="tip-icon"><ShieldCheck size={18} /></span><h3>A little safety reminder</h3><p>Arrange handovers in a busy public place. Never share a verification code or payment details.</p><Link to="/report">Create a report <ArrowRight size={14} /></Link></div>
            <div className="dashboard-notice"><Bell size={16} /><p><strong>Public reports</strong><br />Reports can be viewed by anyone. Avoid publishing private identifying details.</p></div>
          </aside>
        </div>
      </div>
    </div>
    </>
  )
}

export default DashboardPage
