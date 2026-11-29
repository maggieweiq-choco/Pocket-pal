import { rateLimit } from 'express-rate-limit'

// Per-IP limits on the login endpoints, so nobody can guess passwords or create accounts in bulk.
// AUTH_RATE_LIMIT changes the number of tries (the tests use it); the defaults suit real use.
const max = Number(process.env.AUTH_RATE_LIMIT) || 10

const limiter = (windowMinutes, options = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many tries. Please wait a few minutes and try again.' },
    ...options
  })

// Logging in / resetting a password: 10 failed tries per 15 minutes (successful logins don't count)
export const loginLimit = limiter(15, { skipSuccessfulRequests: true })

// Creating things: 10 sign-ups, demo accounts or reset emails per hour
export const createLimit = limiter(60)

// Photo uploads: 20 per hour per account (each one lands in Cloudinary storage)
export const uploadLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Math.max(max, 20),
  keyGenerator: (req) => `user-${req.user.id}`,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many photo uploads. Please try again in an hour.' }
})
