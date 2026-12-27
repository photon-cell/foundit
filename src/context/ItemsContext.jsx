import { useCallback, useEffect, useMemo, useState } from 'react'
import { ItemsContext } from './itemsContext.js'
import { useAuth } from '../hooks/useAuth.js'
import {
  createItem as createItemRecord,
  deleteItem as deleteItemRecord,
  fetchItems,
  toggleItemResolved,
  updateItem as updateItemRecord,
} from '../services/itemsService.js'

function getErrorMessage(error) {
  const message = error?.message || 'Something went wrong while loading reports.'
  const normalizedMessage = message.toLowerCase()
  if (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    normalizedMessage.includes('public.items') && normalizedMessage.includes('schema cache')
  ) {
    return `The Supabase items table is unavailable. Run supabase/schema.sql in your project's SQL Editor. (${message})`
  }
  if (normalizedMessage.includes('row-level security') || error?.code === '42501') {
    return `Supabase denied this change. Confirm you are signed in and that the items RLS policies from supabase/schema.sql are installed. (${message})`
  }
  if (normalizedMessage.includes('bucket not found') || normalizedMessage.includes('item-images')) {
    return `The item-images storage bucket is unavailable or its policy rejected the upload. Run supabase/schema.sql and check the bucket policies. (${message})`
  }
  return message
}

export function ItemsProvider({ children }) {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const nextItems = await fetchItems()
      setItems(nextItems)
      return true
    } catch (fetchError) {
      setError(getErrorMessage(fetchError))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchItems()
      .then((nextItems) => {
        if (active) setItems(nextItems)
      })
      .catch((fetchError) => {
        if (active) setError(getErrorMessage(fetchError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const addItem = useCallback(async (data, imageFile) => {
    setError('')
    try {
      const item = await createItemRecord(data, imageFile, user)
      setItems((currentItems) => [item, ...currentItems])
      return item.id
    } catch (createError) {
      setError(getErrorMessage(createError))
      return null
    }
  }, [user])

  const updateItem = useCallback(async (id, updates, newImageFile, removeImageFile) => {
    setError('')
    try {
      const item = await updateItemRecord(id, updates, newImageFile, user, removeImageFile)
      setItems((currentItems) => currentItems.map((entry) => (entry.id === id ? item : entry)))
      return item
    } catch (updateError) {
      setError(getErrorMessage(updateError))
      return null
    }
  }, [user])

  const deleteItem = useCallback(async (item) => {
    setError('')
    try {
      await deleteItemRecord(item)
      setItems((currentItems) => currentItems.filter((entry) => entry.id !== item.id))
      return true
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
      return false
    }
  }, [])

  const toggleResolved = useCallback(async (id) => {
    const item = items.find((entry) => entry.id === id)
    if (!item || !user || item.userId !== user.id) return false
    setError('')
    try {
      const updatedItem = await toggleItemResolved(id, !item.isResolved)
      setItems((currentItems) => currentItems.map((entry) => (entry.id === id ? updatedItem : entry)))
      return true
    } catch (toggleError) {
      setError(getErrorMessage(toggleError))
      return false
    }
  }, [items, user])

  const myItems = useMemo(
    () => user ? items.filter((item) => item.userId === user.id) : [],
    [items, user],
  )

  const value = useMemo(
    () => ({ items, myItems, loading, error, refreshItems, addItem, updateItem, deleteItem, toggleResolved }),
    [items, myItems, loading, error, refreshItems, addItem, updateItem, deleteItem, toggleResolved],
  )

  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>
}
