import { ArrowRight, Bell, Check, ChevronRight, CircleHelp, Heart, MapPin, Pencil, Plus, RotateCcw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClaimThread from '../components/ClaimThread.jsx'
import MatchConfidence from '../components/MatchConfidence.jsx'
import { DashboardSkeleton } from '../components/Skeletons.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'
import { useToast } from '../hooks/useToast.js'
import { fetchClaimsForUser } from '../services/claimsService.js'
import { formatDate } from '../utils/format.js'
import { findPotentialMatches } from '../utils/matching.js'

function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const { items, myItems, loading, error, refreshItems, deleteItem, toggleResolved } = useItems()
  const [searchParams, setSearchParams] = useSearchParams()
  const [claims, setClaims] = useState([])
  const [claimsLoading, setClaimsLoading] = useState(true)
  const [claimsError, setClaimsError] = useState('')
  const matches = findPotentialMatches(myItems, items)
  const resolvedCount = myItems.filter((item) => item.isResolved).length
  const fullName = user.user_metadata?.full_name || 'Community member'
  const firstName = fullName.split(/\s+/)[0]
  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const activeClaimTab = searchParams.get('tab') === 'sent' ? 'sent' : 'incoming'
  const selectedClaimId = searchParams.get('claim')
  const selectedClaim = claims.find((claim) => claim.id === selectedClaimId)
  const visibleClaims = claims.filter((claim) => activeClaimTab === 'incoming' ? claim.isIncoming : !claim.isIncoming)

  const refreshClaims = useCallback(async () => {
    setClaimsLoading(true)
    setClaimsError('')
    try {
      setClaims(await fetchClaimsForUser(user.id))
      return true
    } catch (fetchError) {
      const message = fetchError?.message || 'Unable to load claims and messages.'
      if (fetchError?.code === '42P01' || fetchError?.code === 'PGRST205' || message.toLowerCase().includes('claims')) {
        setClaimsError(`Claims are not set up yet. Run supabase/claims_schema.sql in your Supabase SQL Editor. (${message})`)
      } else {
        setClaimsError(message)
      }
      return false
    } finally {
      setClaimsLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    let active = true
    fetchClaimsForUser(user.id)
      .then((nextClaims) => {
        if (active) {
          setClaims(nextClaims)
          setClaimsError('')
        }
      })
      .catch((fetchError) => {
        if (!active) return
        const message = fetchError?.message || 'Unable to load claims and messages.'
        if (fetchError?.code === '42P01' || fetchError?.code === 'PGRST205' || message.toLowerCase().includes('claims')) {
          setClaimsError(`Claims are not set up yet. Run supabase/claims_schema.sql in your Supabase SQL Editor. (${message})`)
        } else {
          setClaimsError(message)
        }
      })
      .finally(() => {
        if (active) setClaimsLoading(false)
      })
    return () => { active = false }
  }, [user.id])

  function chooseClaimTab(tab) {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', tab)
    nextParams.delete('claim')
    setSearchParams(nextParams)
  }

  function openClaim(claim) {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', claim.isIncoming ? 'incoming' : 'sent')
    nextParams.set('claim', claim.id)
    setSearchParams(nextParams)
  }

  function closeClaim() {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('claim')
    setSearchParams(nextParams)
  }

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
            <span className="avatar profile-avatar">{initials}</span>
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

            <section className="dashboard-section claims-section">
              <div className="dashboard-section-heading"><div><span className="eyebrow">Private conversations</span><h2>Claims &amp; Messages <span className="heading-count">{claims.length.toString().padStart(2, '0')}</span></h2></div></div>
              <div className="claim-tabs" role="tablist" aria-label="Claims inbox">
                <button aria-selected={activeClaimTab === 'incoming'} className={activeClaimTab === 'incoming' ? 'claim-tab active' : 'claim-tab'} onClick={() => chooseClaimTab('incoming')} role="tab" type="button">Incoming <span>{claims.filter((claim) => claim.isIncoming).length}</span></button>
                <button aria-selected={activeClaimTab === 'sent'} className={activeClaimTab === 'sent' ? 'claim-tab active' : 'claim-tab'} onClick={() => chooseClaimTab('sent')} role="tab" type="button">Sent <span>{claims.filter((claim) => !claim.isIncoming).length}</span></button>
              </div>
              {claimsError && <div className="data-message data-error" role="alert"><span>{claimsError}</span><button className="button button-outline" onClick={refreshClaims} type="button">Try again</button></div>}
              {claimsLoading ? <p className="claim-loading" role="status">Loading claims…</p> : !claimsError && visibleClaims.length ? (
                <div className="claims-list">
                  {visibleClaims.map((claim) => (
                    <article className="claim-card" key={claim.id}>
                      <span className="avatar claim-avatar">{claim.counterpartyInitials}</span>
                      <div className="claim-card-copy">
                        <div className="item-card-meta"><span className={`mini-state mini-${claim.item?.status || 'lost'}`}>{claim.item?.status || 'Report'}</span><time dateTime={claim.createdAt}>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(claim.createdAt))}</time></div>
                        <h3><Link to={`/item/${encodeURIComponent(claim.itemId)}`}>{claim.item?.title || 'Report'}</Link></h3>
                        <p>{claim.isIncoming ? 'From' : 'To'} <strong>{claim.counterpartyName}</strong></p>
                      </div>
                      <span className={`claim-status claim-status-${claim.status}`}>{claim.status}</span>
                      <button className="button button-outline claim-open-button" onClick={() => openClaim(claim)} type="button">Open thread <ChevronRight size={14} /></button>
                    </article>
                  ))}
                </div>
              ) : !claimsError ? (
                <div className="empty-state claims-empty"><span className="empty-state-icon"><Bell size={20} /></span><h2>No {activeClaimTab} claims</h2><p>{activeClaimTab === 'incoming' ? 'Claims on your reports will appear here.' : 'Claims you submit on community reports will appear here.'}</p></div>
              ) : null}
              {selectedClaim && <ClaimThread claim={selectedClaim} key={selectedClaim.id} onStatusUpdated={refreshClaims} user={user} />}
              {selectedClaimId && !selectedClaim && !claimsLoading && !claimsError && <p className="claim-error" role="status">That claim isn’t available in your inbox.</p>}
              {selectedClaim && <button className="claim-close-button" onClick={closeClaim} type="button">Close conversation</button>}
            </section>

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
              <div className="profile-card-top"><span className="avatar profile-avatar">{initials}</span><span className="profile-online"><span /> Active member</span></div>
              <h2>{fullName}</h2><p>Your account details stay private.</p>
              <div className="profile-location"><MapPin size={15} /> FoundIt community</div>
              <div className="profile-card-footer"><span><Heart size={14} /> Community helper</span></div>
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
