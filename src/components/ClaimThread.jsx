import { Check, RefreshCw, Send, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast.js'
import {
  fetchClaimMessages,
  sendClaimMessage,
  updateClaimStatus,
} from '../services/claimsService.js'

function formatTimestamp(timestamp) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp))
}

function ClaimThread({ claim, user, onStatusUpdated }) {
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const loadMessages = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      setMessages(await fetchClaimMessages(claim.id, user))
    } catch (loadError) {
      const errorMessage = loadError.message || 'Unable to load this conversation.'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [claim.id, toast, user])

  useEffect(() => {
    let active = true
    fetchClaimMessages(claim.id, user)
      .then((nextMessages) => {
        if (active) setMessages(nextMessages)
      })
      .catch((loadError) => {
        if (active) {
          const errorMessage = loadError.message || 'Unable to load this conversation.'
          setError(errorMessage)
          toast.error(errorMessage)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [claim.id, toast, user])

  async function handleSend(event) {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      await sendClaimMessage({ claimId: claim.id, body: message, user })
      setMessage('')
      await loadMessages(true)
      toast.success('Reply sent.')
    } catch (sendError) {
      const errorMessage = sendError.message || 'Unable to send your reply.'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setSending(false)
    }
  }

  async function handleStatus(status) {
    setError('')
    setUpdatingStatus(true)
    try {
      await updateClaimStatus(claim.id, status)
      const refreshed = await onStatusUpdated()
      if (!refreshed) throw new Error('The status was changed, but the inbox could not refresh. Reload the Dashboard to confirm it.')
      toast.success(status === 'accepted' ? 'Claim accepted.' : 'Claim declined.')
    } catch (statusError) {
      const errorMessage = statusError.message || 'Unable to update this claim.'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setUpdatingStatus(false)
    }
  }

  return (
    <section className="claim-thread" aria-label={`Conversation about ${claim.item?.title || 'this report'}`}>
      <div className="claim-thread-heading">
        <div><span className="eyebrow">Message thread</span><h3>{claim.item?.title || 'Claim conversation'}</h3></div>
        <button className="button button-outline claim-refresh" disabled={refreshing || loading} onClick={() => loadMessages(true)} type="button"><RefreshCw size={14} />Refresh</button>
      </div>
      {claim.isIncoming && claim.status === 'pending' && (
        <div className="claim-review-actions">
          <button className="button button-primary" disabled={updatingStatus} onClick={() => handleStatus('accepted')} type="button"><Check size={15} />Accept</button>
          <button className="button button-outline" disabled={updatingStatus} onClick={() => handleStatus('declined')} type="button"><X size={15} />Decline</button>
        </div>
      )}
      {error && <p className="claim-error" role="alert">{error}</p>}
      {loading ? <p className="claim-thread-empty" role="status">Loading conversation…</p> : (
        <div className="claim-messages">
          {messages.length ? messages.map((entry) => (
            <article className={`claim-message${entry.senderId === user.id ? ' claim-message-own' : ''}`} key={entry.id}>
              <div className="claim-message-meta"><strong>{entry.senderName}</strong><time dateTime={entry.createdAt}>{formatTimestamp(entry.createdAt)}</time></div>
              <p>{entry.body}</p>
            </article>
          )) : <p className="claim-thread-empty">No messages in this conversation yet.</p>}
        </div>
      )}
      <form className="claim-reply-form" onSubmit={handleSend}>
        <label className="form-field">
          <span>Reply to {claim.counterpartyName}</span>
          <textarea maxLength={1000} onChange={(event) => setMessage(event.target.value)} placeholder="Write a helpful reply…" required rows="3" value={message} />
          <small>{message.length}/1,000 characters</small>
        </label>
        <button className="button button-primary" disabled={sending || !message.trim()} type="submit"><Send size={15} />{sending ? 'Sending…' : 'Send reply'}</button>
      </form>
    </section>
  )
}

export default ClaimThread
