import express from 'express'
import { requireAuth } from '../../middlewares/requireAuth.middleware.js'
import { logger } from '../../services/logger.service.js'
import { getComments, addComment, toggleCommentLike } from './comment.controller.js'

const router = express.Router()

function requireMember(req, res, next) {
    return requireAuth(req, res, next, true)
}

router.use((req, res, next) => {
    const context = { method: req.method, path: req.path }
    logger.info('comment.request', context)
    res.on('finish', () => logger.info('comment.response', { ...context, status: res.statusCode }))
    next()
})

router.get('/', getComments)
router.post('/', requireMember, addComment)
router.put('/:commentId/like', requireMember, toggleCommentLike)
router.delete('/:commentId/like', requireMember, toggleCommentLike)
router.use((req, res) => {
    logger.warn('comment.route.missing', { method: req.method, path: req.path })
    res.status(404).json({ error: 'Comment route not found' })
})

export function commentError(err, req, res, next) {
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    logger.error('comment.failed', { method: req.method, path: req.path, status, reason: err.message })
    const error = err.type === 'entity.parse.failed' ? 'Invalid JSON' : err.message
    res.status(status).json({ error: status === 500 ? 'Could not complete comment request' : error })
}

export const commentRoutes = router
