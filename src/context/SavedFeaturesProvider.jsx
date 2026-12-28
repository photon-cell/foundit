import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import {
  createSavedSearch as createSavedSearchRecord,
  deleteSavedSearch as deleteSavedSearchRecord,
  fetchSavedItemIds,
  fetchSavedSearches,
  removeSavedItem,
  saveItem,
} from '../services/savedFeaturesService.js'
import { SavedFeaturesContext } from './savedFeaturesContext.js'

const EMPTY_DATA = { userId: '', savedItemIds: [], savedSearches: [], error: '' }

function getSetupMessage(error) {
  const message = error?.message || 'Unable to load saved features.'
  if (error?.code === '42P01' || error?.code === 'PGRST205' || message.toLowerCase().includes('saved_items') || message.toLowerCase().includes('saved_searches')) {
    return `Saved reports and searches are not set up yet. Run supabase/schema.sql in your Supabase SQL Editor. (${message})`
  }
  return message
}

export function SavedFeaturesProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const { error: showError } = useToast()
  const [data, setData] = useState(EMPTY_DATA)

  useEffect(() => {
    if (authLoading) return undefined
    if (!user?.id) return undefined

    let active = true
    Promise.all([fetchSavedItemIds(user), fetchSavedSearches(user)])
      .then(([savedItemIds, savedSearches]) => {
        if (active) setData({ userId: user.id, savedItemIds, savedSearches, error: '' })
      })
      .catch((error) => {
        if (!active) return
        const message = getSetupMessage(error)
        console.error('Unable to load saved FoundIt features.', error)
        setData({ userId: user.id, savedItemIds: [], savedSearches: [], error: message })
        showError(message)
      })

    return () => { active = false }
  }, [authLoading, showError, user])

  const toggleSavedItem = useCallback(async (itemId) => {
    if (!user?.id || data.userId !== user.id) throw new Error('Sign in before saving a report.')
    const isSaved = data.savedItemIds.includes(itemId)
    if (isSaved) {
      await removeSavedItem(user, itemId)
      setData((current) => current.userId === user.id
        ? { ...current, savedItemIds: current.savedItemIds.filter((id) => id !== itemId) }
        : current)
      return false
    }
    await saveItem(user, itemId)
    setData((current) => current.userId === user.id
      ? { ...current, savedItemIds: [itemId, ...current.savedItemIds] }
      : current)
    return true
  }, [data.savedItemIds, data.userId, user])

  const createSavedSearch = useCallback(async (search) => {
    if (!user?.id || data.userId !== user.id) throw new Error('Sign in before saving a search.')
    const created = await createSavedSearchRecord(user, search)
    setData((current) => current.userId === user.id
      ? { ...current, savedSearches: [created, ...current.savedSearches] }
      : current)
    return created
  }, [data.userId, user])

  const removeSavedSearch = useCallback(async (searchId) => {
    if (!user?.id || data.userId !== user.id) throw new Error('Sign in before managing saved searches.')
    await deleteSavedSearchRecord(user, searchId)
    setData((current) => current.userId === user.id
      ? { ...current, savedSearches: current.savedSearches.filter((search) => search.id !== searchId) }
      : current)
  }, [data.userId, user])

  const value = useMemo(() => ({
    savedItemIds: data.userId === user?.id ? data.savedItemIds : [],
    savedSearches: data.userId === user?.id ? data.savedSearches : [],
    error: data.userId === user?.id ? data.error : '',
    loading: authLoading || Boolean(user?.id && data.userId !== user.id),
    toggleSavedItem,
    createSavedSearch,
    removeSavedSearch,
  }), [authLoading, createSavedSearch, data, removeSavedSearch, toggleSavedItem, user?.id])

  return <SavedFeaturesContext.Provider value={value}>{children}</SavedFeaturesContext.Provider>
}
