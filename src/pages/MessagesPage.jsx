import { ArrowLeft, MessageCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClaimThread from '../components/ClaimThread.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { fetchClaimsForUser } from '../services/claimsService.js'

function MessagesPage() {
  const { user } = useAuth()
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('claim')
  const selected = claims.find((claim) => claim.id === selectedId)
  const visible = useMemo(() => claims.filter((claim) => filter === 'all' || (filter === 'incoming' ? claim.isIncoming : !claim.isIncoming)), [claims, filter])

  const refresh = async () => {
    try { setClaims(await fetchClaimsForUser(user.id, user)); setError(''); return true }
    catch (loadError) { setError(loadError.message || 'Unable to load your messages.'); return false }
    finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    fetchClaimsForUser(user.id, user).then((rows) => { if (active) setClaims(rows) }).catch((loadError) => { if (active) setError(loadError.message || 'Unable to load your messages.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user])

  function chooseClaim(id) { setParams(id ? { claim: id } : {}) }

  return <>
    <title>Messages — FoundIt</title>
    <section className="container messages-page">
      <div className="messages-heading"><div><span className="eyebrow">Private conversations</span><h1>Messages</h1><p>Keep claim conversations and handovers in one place.</p></div><Link className="text-link" to="/dashboard">My reports</Link></div>
      {error && <p className="data-message data-error" role="alert">{error}</p>}
      <div className={`messages-inbox${selected ? ' has-selection' : ''}`}>
        <aside className="messages-list-pane" aria-label="Message threads">
          <div className="messages-filters" role="tablist" aria-label="Filter conversations">
            {[['all', 'All'], ['incoming', 'Incoming'], ['sent', 'Sent']].map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={filter === key} className={filter === key ? 'claim-tab active' : 'claim-tab'} onClick={() => setFilter(key)}>{label}</button>)}
          </div>
          {loading ? <p className="messages-empty">Loading conversations…</p> : visible.length ? visible.map((claim) => <button type="button" key={claim.id} className={`messages-thread-row${claim.id === selectedId ? ' selected' : ''}`} onClick={() => chooseClaim(claim.id)}><span className="avatar claim-avatar">{claim.counterpartyInitials}</span><span className="messages-thread-copy"><strong>{claim.item?.title || 'Report'}</strong><small>{claim.isIncoming ? 'From' : 'To'} {claim.counterpartyName}</small><time>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(claim.createdAt))}</time></span><span className={`claim-status claim-status-${claim.status}`}>{claim.status}</span></button>) : <p className="messages-empty">No conversations here yet.</p>}
        </aside>
        <section className="messages-chat-pane" aria-label="Active conversation">
          {selected ? <><button className="messages-back" type="button" onClick={() => chooseClaim(null)}><ArrowLeft size={15} />Back to threads</button><ClaimThread claim={selected} user={user} onStatusUpdated={refresh} /></> : <div className="messages-placeholder"><span className="empty-state-icon"><MessageCircle size={22} /></span><h2>Select a conversation</h2><p>Choose a claim thread to read or reply.</p></div>}
        </section>
      </div>
    </section>
  </>
}

export default MessagesPage
