const COMPRESSIBLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Unable to decode this image.'))
    }
    image.src = objectUrl
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('The browser could not encode this image.'))
    }, type, quality)
  })
}

function imageFileName(name, type) {
  const extension = type === 'image/webp' ? 'webp' : 'jpg'
  const baseName = name.replace(/\.[^.]+$/, '') || 'image'
  return `${baseName}.${extension}`
}

export async function compressImage(file, { maxWidth = 1280, maxHeight = 1280, quality = 0.8 } = {}) {
  if (!file || !COMPRESSIBLE_TYPES.has(file.type)) return file
  if (maxWidth <= 0 || maxHeight <= 0 || quality <= 0 || quality > 1) return file

  let bitmap
  try {
    const image = typeof createImageBitmap === 'function'
      ? (bitmap = await createImageBitmap(file))
      : await loadImage(file)
    const width = image.width
    const height = image.height
    if (!width || !height) return file

    const scale = Math.min(1, maxWidth / width, maxHeight / height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) return file
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    let blob = await canvasToBlob(canvas, 'image/webp', quality)
    if (blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', quality)
    if (!['image/webp', 'image/jpeg'].includes(blob.type) || blob.size >= file.size) return file

    return new File([blob], imageFileName(file.name, blob.type), {
      type: blob.type,
      lastModified: file.lastModified,
    })
  } catch (error) {
    console.warn('Image compression failed; uploading the original image.', error)
    return file
  } finally {
    bitmap?.close()
  }
}
