import crypto from 'node:crypto'
import { HttpError } from './httpError.js'

// Signed upload to Cloudinary's REST API (no SDK needed).
// Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in the environment.
const FOLDER = 'pocketpal'

export const cloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)

// Only accept images we stored ourselves, never an arbitrary URL typed by a user
export function isOurImageUrl(url) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  return typeof url === 'string' && Boolean(cloud) &&
    url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)
}

export async function uploadImage(buffer, mimeType) {
  if (!cloudinaryConfigured()) throw new HttpError(503, 'Image uploads are not set up on this server')

  const timestamp = Math.floor(Date.now() / 1000)
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${FOLDER}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest('hex')

  const form = new FormData()
  form.append('file', new Blob([buffer], { type: mimeType }))
  form.append('folder', FOLDER)
  form.append('timestamp', String(timestamp))
  form.append('api_key', process.env.CLOUDINARY_API_KEY)
  form.append('signature', signature)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: form
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    console.error('Cloudinary upload failed:', data.error?.message ?? response.status)
    throw new HttpError(502, 'Could not upload the image. Please try again.')
  }
  return data.secure_url
}
