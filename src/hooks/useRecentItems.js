import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from './useToast.js'
import { addRecentItemId, readRecentItemIds, writeRecentItemIds } from '../utils/savedFeatures.js'

export function useRecentItems() {
  const toast = useToast()
  const [history, setHistory] = useState(() => {
    try {
      return { ids: readRecentItemIds(window.localStorage), error: '', storageError: null }
    } catch (storageError) {
      return {
        ids: [],
        error: 'Recently viewed reports are unavailable because browser storage could not be read.',
        storageError,
      }
    }
  })
  const currentIds = useRef(history.ids)

  useEffect(() => {
    if (!history.storageError) return
    console.error(history.error, history.storageError)
    toast.error(history.error)
  }, [history.error, history.storageError, toast])

  const recordViewed = useCallback((itemId) => {
    try {
      const nextIds = addRecentItemId(currentIds.current, itemId)
      writeRecentItemIds(window.localStorage, nextIds)
      currentIds.current = nextIds
      setHistory({ ids: nextIds, error: '', storageError: null })
    } catch (storageError) {
      const message = 'Recently viewed reports could not be saved in this browser.'
      console.error(message, storageError)
      setHistory((current) => ({ ...current, error: message, storageError }))
      toast.error(message)
    }
  }, [toast])

  return { recentItemIds: history.ids, recordViewed, error: history.error }
}
