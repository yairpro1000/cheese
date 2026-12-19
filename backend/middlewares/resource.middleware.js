import { ObjectId } from 'mongodb'
import { requireAuth } from './requireAuth.middleware.js'
import { logger } from '../services/logger.service.js'

export function member(scope) {
    return (req, res, next) => requireAuth(req, res, next, true, scope)
}

export function requestLog(scope) {
    return (req, res, next) => {
        const context = { method: req.method, path: req.path }
        logger.info(scope + '.request', context)
        res.on('finish', () => logger.info(scope + '.response', { ...context, status: res.statusCode }))
        next()
    }
}

export function fail(status, reason) {
    throw Object.assign(new Error(reason), { status, publicMessage: reason })
}

export function objectId(id, field) {
    logger.info('resource.id.check', { field })
    if (typeof id !== 'string' || !ObjectId.isValid(id)) fail(400, 'Invalid ' + field)
    logger.info('resource.id.valid', { field, id })
    return new ObjectId(id)
}

export function resourceError(scope) {
    return (err, req, res, next) => {
        if (res.headersSent) return next(err)
        const status = err.status >= 400 && err.status < 500 ? err.status : 500
        const reason = err.type === 'entity.parse.failed' ? 'Invalid JSON' : err.message
        logger.error(scope + '.failed', { method: req.method, path: req.path, status, reason })
        const error = status === 500 ? 'Could not complete request' : err.publicMessage || reason
        res.status(status).json({ error })
    }
}
