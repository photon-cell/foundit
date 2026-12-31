import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js'
import { compressImage } from '../utils/imageCompression.js'

const IMAGE_BUCKET = 'item-images'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const demoItems = [
  {
    id: 'demo-blue-backpack',
    user_id: 'demo',
    title: 'Blue backpack',
    description: 'A navy backpack with a silver side pocket clip. Found near the east library entrance.',
    category: 'Bags & luggage',
    status: 'found',
    workflow_status: 'Looking for matches',
    is_resolved: false,
    location: 'Central Library',
    latitude: 27.7172,
    longitude: 85.324,
    date: '2026-12-29',
    color: 'Navy blue',
    brand: 'Osprey',
    image_url: '/demo-backpack.svg',
    image_path: null,
    reporter_name: 'Maya R.',
    reporter_initials: 'MR',
    created_at: '2026-12-29T14:20:00.000Z',
  },
  {
    id: 'demo-silver-watch',
    user_id: 'demo',
    title: 'Silver wrist watch',
    description: 'A small silver watch with a worn leather strap and a black dial.',
    category: 'Accessories',
    status: 'lost',
    workflow_status: 'Looking for matches',
    is_resolved: false,
    location: 'Riverside Park',
    latitude: 27.7048,
    longitude: 85.3086,
    date: '2026-12-28',
    color: 'Silver',
    brand: 'Seiko',
    image_url: '/demo-watch.svg',
    image_path: null,
    reporter_name: 'Noah K.',
    reporter_initials: 'NK',
    created_at: '2026-12-28T09:10:00.000Z',
  },
  {
    id: 'demo-wireless-earbuds',
    user_id: 'demo',
    title: 'White wireless earbuds',
    description: 'Wireless earbuds in a compact white charging case. A small blue sticker is on the lid.',
    category: 'Electronics',
    status: 'found',
    workflow_status: 'Looking for matches',
    is_resolved: false,
    location: 'Metro Central',
    latitude: 27.699,
    longitude: 85.316,
    date: '2026-12-27',
    color: 'White',
    brand: 'Apple',
    image_url: '/demo-earbuds.svg',
    image_path: null,
    reporter_name: 'Elena S.',
    reporter_initials: 'ES',
    created_at: '2026-12-27T17:45:00.000Z',
  },
  {
    id: 'demo-brown-wallet',
    user_id: 'demo',
    title: 'Brown leather wallet',
    description: 'A slim brown leather wallet with a stitched edge and a brass zipper.',
    category: 'Documents',
    status: 'lost',
    workflow_status: 'Looking for matches',
    is_resolved: false,
    location: 'Union Café',
    latitude: 27.712,
    longitude: 85.315,
    date: '2026-12-26',
    color: 'Brown',
    brand: '',
    image_url: '/demo-wallet.svg',
    image_path: null,
    reporter_name: 'Sam P.',
    reporter_initials: 'SP',
    created_at: '2026-12-26T12:30:00.000Z',
  },
]

function mapItem(row) {
  const createdAt = row.created_at
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    workflowStatus: row.workflow_status,
    isResolved: row.is_resolved,
    location: row.location,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    date: row.date,
    color: row.color,
    brand: row.brand || '',
    imageUrl: row.image_url,
    imagePath: row.image_path,
    image: row.image_url || '/item-placeholder.svg',
    reporter: row.reporter_name,
    initials: row.reporter_initials,
    createdAt,
    updatedAt: row.updated_at,
    timeAgo: createdAt ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(createdAt)) : '',
  }
}

function normalizeCoordinate(value, minimum, maximum) {
  if (value === undefined || value === null || value === '') return null
  const coordinate = Number(value)
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    throw new Error('Choose a valid location pin before saving this report.')
  }
  return coordinate
}

function requireUser(user) {
  if (!user?.id) throw new Error('You must be signed in to manage a report.')
}

function validateImage(file) {
  if (!Object.prototype.hasOwnProperty.call(IMAGE_EXTENSIONS, file.type)) {
    throw new Error('Choose a JPG, PNG, or WEBP image.')
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('Choose an image smaller than 5 MB.')
  }
}

async function uploadImage(file, user) {
  validateImage(file)
  const uploadFile = await compressImage(file)
  const uniqueId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const filename = `${uniqueId}.${IMAGE_EXTENSIONS[uploadFile.type]}`
  const path = `${user.id}/${filename}`
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, uploadFile, {
    cacheControl: '3600',
    contentType: uploadFile.type,
    upsert: false,
  })
  if (error) throw error

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
  return { imagePath: path, imageUrl: data.publicUrl }
}

async function removeImage(path) {
  if (!path) return
  try {
    const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([path])
    if (error) console.error(`Unable to remove item image "${path}".`, error)
  } catch (error) {
    console.error(`Unable to remove item image "${path}".`, error)
  }
}

function reporterDetails(user) {
  const name = user.user_metadata?.full_name?.trim() || 'Community member'
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  return { reporter_name: name, reporter_initials: initials || 'CM' }
}

export async function fetchItems() {
  if (!isSupabaseConfigured || !supabase) {
    return demoItems.map(mapItem)
  }
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(mapItem)
}

export async function createItem(data, imageFile, user) {
  requireUser(user)
  const latitude = normalizeCoordinate(data.latitude, -90, 90)
  const longitude = normalizeCoordinate(data.longitude, -180, 180)
  let image = {}
  if (imageFile) image = await uploadImage(imageFile, user)

  let result
  try {
    result = await supabase
      .from('items')
      .insert({
        user_id: user.id,
        title: data.title,
        description: data.description,
        category: data.category,
        status: data.status,
        workflow_status: 'Looking for matches',
        is_resolved: false,
        location: data.location,
        latitude,
        longitude,
        date: data.date,
        color: data.color,
        brand: data.brand || '',
        image_url: image.imageUrl || null,
        image_path: image.imagePath || null,
        ...reporterDetails(user),
      })
      .select()
      .single()
  } catch (error) {
    if (image.imagePath) await removeImage(image.imagePath)
    throw error
  }

  if (result.error) {
    if (image.imagePath) await removeImage(image.imagePath)
    throw result.error
  }
  return mapItem(result.data)
}

export async function updateItem(id, updates, newImageFile, user, removeImageFile = false) {
  requireUser(user)
  const hasLatitude = Object.prototype.hasOwnProperty.call(updates, 'latitude')
  const hasLongitude = Object.prototype.hasOwnProperty.call(updates, 'longitude')
  const latitude = hasLatitude ? normalizeCoordinate(updates.latitude, -90, 90) : null
  const longitude = hasLongitude ? normalizeCoordinate(updates.longitude, -180, 180) : null
  const { data: existing, error: lookupError } = await supabase
    .from('items')
    .select('image_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (lookupError) throw lookupError
  if (!existing) throw new Error('This report was not found or you do not have permission to edit it.')

  let image
  if (newImageFile) image = await uploadImage(newImageFile, user)

  const columns = {
    title: updates.title,
    description: updates.description,
    category: updates.category,
    status: updates.status,
    location: updates.location,
    date: updates.date,
    color: updates.color,
    brand: updates.brand || '',
    updated_at: new Date().toISOString(),
  }
  if (hasLatitude) columns.latitude = latitude
  if (hasLongitude) columns.longitude = longitude
  if (image || removeImageFile) {
    columns.image_url = image?.imageUrl || null
    columns.image_path = image?.imagePath || null
  }

  let result
  try {
    result = await supabase
      .from('items')
      .update(columns)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()
  } catch (error) {
    if (image?.imagePath) await removeImage(image.imagePath)
    throw error
  }
  if (result.error) {
    if (image?.imagePath) await removeImage(image.imagePath)
    throw result.error
  }

  if ((image || removeImageFile) && existing.image_path) await removeImage(existing.image_path)
  return mapItem(result.data)
}

export async function deleteItem(item) {
  if (!item?.id || !item.userId) throw new Error('This report is missing its owner information.')
  const { data, error } = await supabase
    .from('items')
    .delete()
    .eq('id', item.id)
    .eq('user_id', item.userId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('This report was not found or you do not have permission to delete it.')
  await removeImage(item.imagePath)
}

export async function toggleItemResolved(id, isResolved) {
  const { data, error } = await supabase
    .from('items')
    .update({
      is_resolved: isResolved,
      workflow_status: isResolved ? 'Resolved' : 'Looking for matches',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return mapItem(data)
}
