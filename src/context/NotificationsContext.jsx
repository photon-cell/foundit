import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import { supabase } from '../lib/supabaseClient.js'
import { fetchClaimsForUser } from '../services/claimsService.js'

import { NotificationsContext } from './notificationsContext.js'

export function NotificationsProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [notificationState, setNotificationState] = useState({ userId: '', entries: [] })
  const notifications = notificationState.userId === user?.id ? notificationState.entries : []

  const addNotification = useCallback((entry) => {
    setNotificationState((current) => ({ userId: user.id, entries: [{ ...entry, id: `${Date.now()}-${Math.random()}`, read: false }, ...(current.userId === user.id ? current.entries : [])].slice(0, 15) }))
    toast.info(entry.title)
  }, [toast, user])

  useEffect(() => {
    if (!user?.id) return undefined
    let active = true
    let claimIds = new Set()
    fetchClaimsForUser(user.id).then((claims) => {
      if (active) claimIds = new Set(claims.map((claim) => claim.id))
    }).catch((error) => console.warn('Unable to prepare message notifications.', error))

    const channel = supabase.channel(`foundit-notifications-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'claim_messages' }, (payload) => {
        const row = payload.new
        if (row.sender_id !== user.id && claimIds.has(row.claim_id)) {
          addNotification({ title: 'New message', detail: row.body, to: '/messages', createdAt: row.created_at })
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'claims', filter: `owner_id=eq.${user.id}` }, (payload) => {
        claimIds.add(payload.new.id)
        addNotification({ title: 'New claim', detail: 'Someone is interested in your report.', to: '/messages', createdAt: payload.new.created_at })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'items' }, (payload) => {
        const row = payload.new
        if (row.user_id !== user.id) addNotification({ title: `New ${row.status} report: “${row.title}”`, detail: row.location || 'Community report', to: `/item/${encodeURIComponent(row.id)}`, createdAt: row.created_at })
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.warn('FoundIt realtime notifications are unavailable.')
      })
    return () => { active = false; supabase.removeChannel(channel) }
  }, [user?.id, addNotification])

  const markAllRead = useCallback(() => setNotificationState((current) => ({ ...current, entries: current.entries.map((entry) => ({ ...entry, read: true })) })), [])
  return <NotificationsContext.Provider value={{ notifications, markAllRead }}>{children}</NotificationsContext.Provider>
}
