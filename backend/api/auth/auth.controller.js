import { authService } from './auth.service.js'
import { logger } from '../../services/logger.service.js'

const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
}

export function startSession(res, user, status) {
    logger.info('auth.session.start', { userId: user._id, ...cookieOptions, configuredSecret: !!process.env.SECRET })
    res.cookie('loginToken', authService.getLoginToken(user), cookieOptions)
    logger.info('auth.session.started', { userId: user._id, status })
    res.status(status).json(user)
}

export async function login(req, res) {
    const { username, password } = req.body ?? {}
    startSession(res, await authService.login(username, password), 200)
}

export async function signup(req, res) {
    startSession(res, await authService.signup(req.body ?? {}), 201)
}

export function logout(req, res) {
    logger.info('auth.logout.start', { hasCookie: !!req.cookies?.loginToken, ...cookieOptions })
    res.clearCookie('loginToken', cookieOptions)
    logger.info('auth.logout.complete', { status: 200 })
    res.json({ msg: 'Logged out successfully' })
}

export function authError(err, req, res, next) {
    if (res.headersSent) return next(err)
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    const error = err.type === 'entity.parse.failed' ? 'Invalid JSON' : err.publicMessage
    logger.error('auth.request.failed', {
        path: req.path, status, reason: err.type || err.code || err.message
    })
    res.status(status).json({ error: error || 'Could not complete account request.' })
}
