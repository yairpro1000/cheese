import { config } from '../config/index.js'
import { logger } from '../services/logger.service.js'
import { asyncLocalStorage } from '../services/als.service.js'

export function requireAuth(req, res, next, strict = false, scope = 'comment') {
	const { loggedinUser } = asyncLocalStorage.getStore()
	req.loggedinUser = loggedinUser

	if (strict) {
		const context = { method: req.method, guestMode: !!config.isGuestMode, strict }
		logger.info(scope + '.auth.check', context)
		if (!loggedinUser?._id) {
			const reason = req.cookies?.loginToken ? 'Invalid login token' : 'Missing login token'
			logger.warn(scope + '.auth.denied', { ...context, reason })
			return res.status(401).json({ error: reason })
		}
		logger.info(scope + '.auth.allowed', context)
		return next()
	}

	if (config.isGuestMode && !loggedinUser) {
		req.loggedinUser = { _id: '', fullname: 'Guest' }
		return next()
	}
	if (!loggedinUser) return res.status(401).send('Not Authenticated')
	next()
}

export function requireAdmin(req, res, next) {
	const { loggedinUser } = asyncLocalStorage.getStore()
    
	if (!loggedinUser) return res.status(401).send('Not Authenticated')
	if (!loggedinUser.isAdmin) {
		logger.warn(loggedinUser.fullname + 'attempted to perform admin action')
		res.status(403).end('Not Authorized')
		return
	}
	next()
}
