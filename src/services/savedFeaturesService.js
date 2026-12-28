import { supabase } from '../lib/supabaseClient.js'

function requireUser(user) {
  if (!user?.id) throw new Error('You must be signed in to manage saved reports or searches.')
}

export async function fetchSavedItemIds(user) {
  requireUser(user)
  const { data, error } = await supabase
    .from('saved_items')
    .select('item_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map((entry) => entry.item_id)
}

export async function saveItem(user, itemId) {
  requireUser(user)
  const { error } = await supabase
    .from('saved_items')
    .insert({ user_id: user.id, item_id: itemId })
  if (error) throw error
}

export async function removeSavedItem(user, itemId) {
  requireUser(user)
  const { error } = await supabase
    .from('saved_items')
    .delete()
    .eq('user_id', user.id)
    .eq('item_id', itemId)
  if (error) throw error
}

export async function fetchSavedSearches(user) {
  requireUser(user)
  const { data, error } = await supabase
    .from('saved_searches')
    .select('id, name, filters, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createSavedSearch(user, { name, filters }) {
  requireUser(user)
  const { data, error } = await supabase
    .from('saved_searches')
    .insert({ user_id: user.id, name: name.trim(), filters })
    .select('id, name, filters, created_at')
    .single()
  if (error) throw error
  return data
}

export async function deleteSavedSearch(user, searchId) {
  requireUser(user)
  const { error } = await supabase
    .from('saved_searches')
    .delete()
    .eq('user_id', user.id)
    .eq('id', searchId)
  if (error) throw error
}
