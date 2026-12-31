import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js'
import { fetchClaimNotificationContext } from '../services/claimsService.js'
import { fetchSavedSearches } from '../services/savedFeaturesService.js'
import { matchesSavedSearch } from '../utils/savedFeatures.js'

import { NotificationsContext } from './notificationsContext.js'

export function NotificationsProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [notificationState, setNotificationState] = useState({ userId: '', entries: [] })
  const seenMessageIds = useRef(new Set())
  const notifications = notificationState.userId === user?.id ? notificationState.entries : []

  const addNotification = useCallback((entry) => {
    setNotificationState((current) => ({ userId: user.id, entries: [{ ...entry, id: `${Date.now()}-${Math.random()}`, read: false }, ...(current.userId === user.id ? current.entries : [])].slice(0, 15) }))
    toast.info(entry.title)
  }, [toast, user])

  const notifyNewReport = useCallback(async (row) => {
    if (row.user_id === user.id) return
    try {
      const savedSearches = await fetchSavedSearches(user)
      const matches = savedSearches.filter((search) => matchesSavedSearch(row, search.filters))
      if (matches.length) {
        const searchLabel = matches.length === 1 ? `“${matches[0].name}”` : `${matches.length} saved searches`
        addNotification({
          title: `New match for ${searchLabel}`,
          detail: `${row.title} · ${row.location || 'Community report'}`,
          to: `/item/${encodeURIComponent(row.id)}`,
          createdAt: row.created_at,
        })
        return
      }
    } catch (error) {
      console.error('Unable to check saved searches for a new report.', error)
    }

    addNotification({
      title: `New ${row.status} report: “${row.title}”`,
      detail: row.location || 'Community report',
      to: `/item/${encodeURIComponent(row.id)}`,
      createdAt: row.created_at,
    })
  }, [addNotification, user])

  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured || !supabase) return undefined
    let active = true
    const channel = supabase.channel(`foundit-notifications-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'claim_messages' }, async (payload) => {
        const row = payload.new
        if (row.sender_id === user.id || seenMessageIds.current.has(row.id)) return
        seenMessageIds.current.add(row.id)
        try {
          const context = await fetchClaimNotificationContext(row.claim_id)
          if (!active || !context) return
          addNotification({ title: `New message on “${context.itemTitle}”`, detail: row.body, to: '/messages', createdAt: row.created_at })
        } catch (error) {
          console.warn('Unable to verify a new message notification.', error)
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'claims', filter: `owner_id=eq.${user.id}` }, (payload) => {
        addNotification({ title: 'New claim', detail: 'Someone is interested in your report.', to: '/messages', createdAt: payload.new.created_at })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'items' }, (payload) => {
        void notifyNewReport(payload.new)
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.warn('FoundIt realtime notifications are unavailable.')
      })
    return () => { active = false; supabase.removeChannel(channel) }
  }, [user?.id, addNotification, notifyNewReport])

  const markAllRead = useCallback(() => setNotificationState((current) => ({ ...current, entries: current.entries.map((entry) => ({ ...entry, read: true })) })), [])
  return <NotificationsContext.Provider value={{ notifications, markAllRead }}>{children}</NotificationsContext.Provider>
}
