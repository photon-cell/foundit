import { supabase } from '../lib/supabaseClient.js'

const CLAIM_ITEM_SELECT = 'id, item_id, claimant_id, owner_id, claimant_name, claimant_initials, status, created_at, updated_at, item:items(id, title, status, location, image_url, is_resolved, reporter_name)'
const MAX_MESSAGE_LENGTH = 1000

export async function fetchPendingIncomingCount(userId) {
  if (!userId) throw new Error('Sign in to view pending claims.')
  const { count, error } = await supabase
    .from('claims')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', userId)
    .eq('status', 'pending')
  if (error) throw error
  return count ?? 0
}

function requireUser(user) {
  if (!user?.id) throw new Error('Sign in to contact the report owner.')
}

function validateMessage(message) {
  if (typeof message !== 'string') throw new Error('Write a message before sending.')
  const body = message.trim()
  if (!body) throw new Error('Write a message before sending.')
  if (body.length > MAX_MESSAGE_LENGTH) throw new Error('Messages must be 1,000 characters or fewer.')
  return body
}

function displayName(user) {
  return user.user_metadata?.full_name?.trim() || 'Community member'
}

function initialsFor(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'CM'
}

function mapClaim(row, userId, currentUser) {
  const item = row.item
  const isIncoming = row.owner_id === userId
  const counterpartyName = isIncoming ? row.claimant_name : item?.reporter_name || 'Report owner'
  const counterpartyInitials = isIncoming ? row.claimant_initials : initialsFor(counterpartyName)
  return {
    id: row.id,
    itemId: row.item_id,
    claimantId: row.claimant_id,
    ownerId: row.owner_id,
    claimantName: row.claimant_id === userId ? currentUser?.user_metadata?.full_name || row.claimant_name : row.claimant_name,
    claimantInitials: row.claimant_id === userId ? initialsFor(currentUser?.user_metadata?.full_name || row.claimant_initials) : row.claimant_initials,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isIncoming,
    counterpartyName,
    counterpartyInitials,
    item: item ? {
      id: item.id,
      title: item.title,
      status: item.status,
      location: item.location,
      imageUrl: item.image_url,
      isResolved: item.is_resolved,
      reporterName: item.reporter_name,
    } : null,
  }
}

export async function createClaim({ item, message, user }) {
  requireUser(user)
  const body = validateMessage(message)
  if (!item?.id || !item.userId) throw new Error('This report is missing its owner information.')
  if (item.userId === user.id) throw new Error('You cannot submit a claim on your own report.')
  if (item.isResolved) throw new Error('This report has been resolved, so new claims are closed.')

  const claimantName = displayName(user)
  const { data: claim, error: claimError } = await supabase
    .from('claims')
    .insert({
      item_id: item.id,
      claimant_id: user.id,
      owner_id: item.userId,
      claimant_name: claimantName,
      claimant_initials: initialsFor(claimantName),
    })
    .select('id, status, created_at')
    .single()
  if (claimError) {
    if (claimError.code === '23505') throw new Error('You have already submitted a claim for this report.')
    throw claimError
  }

  const { error: messageError } = await supabase
    .from('claim_messages')
    .insert({
      claim_id: claim.id,
      sender_id: user.id,
      sender_name: claimantName,
      body,
    })
  if (messageError) {
    const { error: cleanupError } = await supabase.from('claims').delete().eq('id', claim.id)
    if (cleanupError) {
      throw new Error(`Your claim was created, but its first message could not be sent and the claim could not be removed. ${cleanupError.message}`)
    }
    throw messageError
  }

  return { id: claim.id, status: claim.status, createdAt: claim.created_at }
}

export async function fetchClaimsForUser(userId, currentUser) {
  if (!userId) throw new Error('Sign in to view claims.')
  const [incomingResult, sentResult] = await Promise.all([
    supabase.from('claims').select(CLAIM_ITEM_SELECT).eq('owner_id', userId).order('created_at', { ascending: false }),
    supabase.from('claims').select(CLAIM_ITEM_SELECT).eq('claimant_id', userId).order('created_at', { ascending: false }),
  ])
  if (incomingResult.error) throw incomingResult.error
  if (sentResult.error) throw sentResult.error
  return [...incomingResult.data, ...sentResult.data]
    .map((claim) => mapClaim(claim, userId, currentUser))
    .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))
}

export async function fetchClaimForItemAndUser(itemId, userId) {
  if (!itemId || !userId) return null
  const { data, error } = await supabase
    .from('claims')
    .select('id, status, created_at')
    .eq('item_id', itemId)
    .eq('claimant_id', userId)
    .maybeSingle()
  if (error) throw error
  return data ? { id: data.id, status: data.status, createdAt: data.created_at } : null
}

export async function updateClaimStatus(claimId, status) {
  if (!['accepted', 'declined'].includes(status)) throw new Error('Choose an accepted or declined claim status.')
  const { data, error } = await supabase
    .from('claims')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', claimId)
    .select('id, status, updated_at')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('This claim could not be updated. Only its report owner can change the status.')
  return { id: data.id, status: data.status, updatedAt: data.updated_at }
}

export async function fetchClaimMessages(claimId, currentUser) {
  const { data, error } = await supabase
    .from('claim_messages')
    .select('id, sender_id, sender_name, body, created_at')
    .eq('claim_id', claimId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map((message) => ({
    id: message.id,
    senderId: message.sender_id,
    senderName: message.sender_id === currentUser?.id ? displayName(currentUser) : message.sender_name,
    body: message.body,
    createdAt: message.created_at,
  }))
}

export async function sendClaimMessage({ claimId, body: message, user }) {
  requireUser(user)
  const body = validateMessage(message)
  const senderName = displayName(user)
  const { error } = await supabase
    .from('claim_messages')
    .insert({
      claim_id: claimId,
      sender_id: user.id,
      sender_name: senderName,
      body,
    })
  if (error) throw error
}

export async function fetchClaimNotificationContext(claimId) {
  const { data, error } = await supabase
    .from('claims')
    .select('id, item:items(title)')
    .eq('id', claimId)
    .maybeSingle()
  if (error) throw error
  return data ? { itemTitle: data.item?.title || 'your report' } : null
}

export async function updateProfileDisplayName(user, name) {
  requireUser(user)
  const cleanName = name.trim()
  const initials = initialsFor(cleanName)
  const updates = await Promise.all([
    supabase.from('items').update({ reporter_name: cleanName, reporter_initials: initials }).eq('user_id', user.id),
    supabase.from('claims').update({ claimant_name: cleanName, claimant_initials: initials }).eq('claimant_id', user.id),
    supabase.from('claim_messages').update({ sender_name: cleanName }).eq('sender_id', user.id),
  ])
  const failure = updates.find((result) => result.error)
  if (failure) throw failure.error
}
