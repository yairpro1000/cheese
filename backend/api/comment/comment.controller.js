import { readPage } from '../../services/pagination.service.js'
import { ObjectId } from 'mongodb'
import { commentService } from './comment.service.js'
import { logger } from '../../services/logger.service.js'

function validateId(id, field) {
    logger.info('comment.id.check', { field })
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
        throw Object.assign(new Error('Invalid ' + field), { status: 400 })
    }
    logger.info('comment.id.valid', { field, id })
}

export async function getComments(req, res) {
    const { storyId } = req.query
    validateId(storyId, 'story ID')
    const comments = await commentService.query({ storyId, page: readPage('comment', req.query) })
    logger.info('comment.loaded', { storyId, count: comments.items?.length ?? comments.length })
    res.json(comments)
}

export async function addComment(req, res) {
    const { storyId, txt, parentCommentId = null } = req.body ?? {}
    validateId(storyId, 'story ID')
    logger.info('comment.create.check', { reply: parentCommentId !== null })
    if (parentCommentId !== null) validateId(parentCommentId, 'parent comment ID')
    if (typeof txt !== 'string' || !txt.trim()) {
        throw Object.assign(new Error('Comment cannot be empty'), { status: 400 })
    }
    const { _id, username, fullname, imgUrl } = req.loggedinUser
    const result = await commentService.add({
        storyId, parentCommentId, txt: txt.trim(),
        by: { _id, username, fullname, imgUrl }
    })
    logger.info('comment.created', { id: result.comment._id, commentsCount: result.commentsCount })
    res.status(201).json(result)
}

export async function toggleCommentLike(req, res) {
    const { commentId } = req.params
    validateId(commentId, 'comment ID')
    const comment = await commentService.setLike(commentId, req.loggedinUser, req.method === 'PUT')
    res.json(comment)
}
