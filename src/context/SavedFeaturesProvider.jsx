import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import {
  createSavedSearch as createSavedSearchRecord,
  deleteSavedSearch as deleteSavedSearchRecord,
  fetchSavedSearches,
} from '../services/savedFeaturesService.js'
import { readSavedItemIds, writeSavedItemIds } from '../utils/savedFeatures.js'
import { SavedFeaturesContext } from './savedFeaturesContext.js'

const EMPTY_DATA = { userId: '', savedSearches: [], error: '' }

function getLocalSavedItems(userId) {
  if (!userId) return { ids: [], error: '' }
  try {
    return { ids: readSavedItemIds(window.localStorage, userId), error: '' }
  } catch (error) {
    const message = 'Saved reports could not be read from this browser.'
    console.error(message, error)
    return { ids: [], error: message }
  }
}

function getSetupMessage(error) {
  const message = error?.message || 'Unable to load saved features.'
  if (error?.code === '42P01' || error?.code === 'PGRST205' || message.toLowerCase().includes('saved_searches')) {
    return `Saved search alerts are not set up yet. Run supabase/schema.sql in your Supabase SQL Editor. (${message})`
  }
  return message
}

export function SavedFeaturesProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const { error: showError } = useToast()
  const [localSavedItems, setLocalSavedItems] = useState({ userId: '', ids: [], error: '' })
  const [data, setData] = useState(EMPTY_DATA)
  const userId = user?.id || ''
  const storedSavedItems = useMemo(() => getLocalSavedItems(userId), [userId])
  const savedItemIds = useMemo(
    () => userId
      ? localSavedItems.userId === userId ? localSavedItems.ids : storedSavedItems.ids
      : [],
    [localSavedItems, storedSavedItems, userId],
  )
  const savedItemsError = userId && localSavedItems.userId === userId
    ? localSavedItems.error
    : storedSavedItems.error

  useEffect(() => {
    if (authLoading) return undefined
    if (!user?.id) return undefined

    let active = true
    fetchSavedSearches(user)
      .then((savedSearches) => {
        if (active) setData({ userId: user.id, savedSearches, error: '' })
      })
      .catch((error) => {
        if (!active) return
        const message = getSetupMessage(error)
        console.error('Unable to load saved FoundIt features.', error)
        setData({ userId: user.id, savedSearches: [], error: message })
        showError(message)
      })

    return () => { active = false }
  }, [authLoading, showError, user])

  const toggleSavedItem = useCallback(async (itemId) => {
    if (!userId) throw new Error('Sign in before saving a report.')
    if (savedItemsError) throw new Error(savedItemsError)
    const isSaved = savedItemIds.includes(itemId)
    const nextIds = isSaved
      ? savedItemIds.filter((id) => id !== itemId)
      : [itemId, ...savedItemIds]
    const storedIds = writeSavedItemIds(window.localStorage, userId, nextIds)
    setLocalSavedItems({ userId, ids: storedIds, error: '' })
    return !isSaved
  }, [savedItemIds, savedItemsError, userId])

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
    savedItemIds,
    savedSearches: data.userId === user?.id ? data.savedSearches : [],
    error: savedItemsError || (data.userId === user?.id ? data.error : ''),
    loading: authLoading || Boolean(user?.id && data.userId !== user.id),
    toggleSavedItem,
    createSavedSearch,
    removeSavedSearch,
  }), [authLoading, createSavedSearch, data, removeSavedSearch, savedItemIds, savedItemsError, toggleSavedItem, user?.id])

  return <SavedFeaturesContext.Provider value={value}>{children}</SavedFeaturesContext.Provider>
}
