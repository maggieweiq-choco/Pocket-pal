import { createHash, randomBytes } from 'node:crypto'
import { pool } from '../config/database.js'
import { sendEmail } from './mailer.js'

const LIFETIME = { reset: '1 hour' }
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const hash = (token) => createHash('sha256').update(token).digest('hex')

// Only the hash is stored, so a leaked database can't be used to reset anyone's password
export async function createToken(userId, purpose) {
  const token = randomBytes(32).toString('base64url')
  await pool.query(
    `INSERT INTO auth_tokens (user_id, purpose, token_hash, expires_at)
     VALUES ($1, $2, $3, NOW() + $4::interval)`,
    [userId, purpose, hash(token), LIFETIME[purpose]]
  )
  return token
}

// Marks the token used and returns its user id, or null if it is wrong, used, or expired
export async function useToken(token, purpose) {
  if (typeof token !== 'string' || !token) return null
  const { rows: [row] } = await pool.query(
    `UPDATE auth_tokens SET used_at = NOW()
     WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > NOW()
     RETURNING user_id`,
    [hash(token), purpose]
  )
  return row?.user_id ?? null
}

// True if this user was sent this kind of email in the last minute (stops email spam)
export async function sentRecently(userId, purpose) {
  const { rowCount } = await pool.query(
    `SELECT 1 FROM auth_tokens WHERE user_id = $1 AND purpose = $2 AND created_at > NOW() - INTERVAL '1 minute'`,
    [userId, purpose]
  )
  return rowCount > 0
}

// The site's own address, for links in emails
export const siteUrl = (req) => process.env.APP_URL || `${req.protocol}://${req.get('host')}`

const button = (href, label) =>
  `<p><a href="${href}" style="display:inline-block;padding:10px 18px;background:#e8746a;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">${label}</a></p>`

export async function sendResetEmail(req, user) {
  const link = `${siteUrl(req)}/reset-password?token=${await createToken(user.id, 'reset')}`
  await sendEmail({
    to: user.email,
    subject: 'Reset your PocketPal password',
    text: `Someone asked to reset the PocketPal password for ${user.email}.\nSet a new password here:\n${link}\n\nThe link works for 1 hour. If this wasn't you, ignore this email.`,
    html: `<p>Someone asked to reset the PocketPal password for ${escapeHtml(user.email)}.</p>${button(link, 'Set a new password')}<p style="color:#888">The link works for 1 hour. If this wasn't you, ignore this email.</p>`
  })
}
