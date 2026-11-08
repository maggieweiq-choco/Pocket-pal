import express from 'express'
import passport from 'passport'
import { githubConfigured } from '../config/auth.js'

const router = express.Router()

// The logged-in user, or user: null when nobody is logged in
router.get('/login/success', (req, res) => {
  res.status(200).json({ success: Boolean(req.user), user: req.user ?? null })
})

router.get('/login/failed', (req, res) => {
  res.status(401).json({ success: false, message: 'failure' })
})

router.get('/logout', (req, res, next) => {
  req.logout((error) => {
    if (error) return next(error)
    req.session.destroy(() => {
      res.clearCookie('connect.sid')
      res.json({ status: 'logout', user: {} })
    })
  })
})

router.get('/github', (req, res, next) => {
  if (!githubConfigured) {
    return res.status(500).send('GitHub login is not set up yet: add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to server/.env')
  }
  passport.authenticate('github', { scope: ['read:user'] })(req, res, next)
})

router.get(
  '/github/callback',
  passport.authenticate('github', {
    successRedirect: '/',
    failureRedirect: '/auth/login/failed'
  })
)

export default router
