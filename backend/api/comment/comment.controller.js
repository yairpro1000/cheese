import { ObjectId } from 'mongodb'
import { commentService } from './comment.service.js'
import { logger } from '../../services/logger.service.js'

export async function getComments(req, res) {
    const { storyId } = req.query

    if (typeof storyId !== 'string' || !ObjectId.isValid(storyId)) {
        return res.status(400).send('Invalid story ID')
    }

    try {
        const filterBy = { storyId }
        const comments = await commentService.query(filterBy)

        res.json(comments)
    } catch (err) {
        logger.error('Failed to get comments', err)
        res.status(500).send('Failed to get comments')
    }
}

export async function addComment(req, res) {
    const { loggedinUser } = req
    const { storyId, txt } = req.body ?? {}

    if (!loggedinUser?._id) {
        return res.status(401).send('Not authenticated')
    }

    if (typeof storyId !== 'string' || !ObjectId.isValid(storyId)) {
        return res.status(400).send('Invalid story ID')
    }

    if (typeof txt !== 'string' || !txt.trim()) {
        return res.status(400).send('Comment cannot be empty')
    }

    try {
        const comment = {
            storyId,
            txt: txt.trim(),
            by: {
                _id: loggedinUser._id,
                username: loggedinUser.username,
                fullname: loggedinUser.fullname,
                imgUrl: loggedinUser.imgUrl
            }
        }

        // result will contain also the updated commentsCount from the story
        const result = await commentService.add(comment)

        if (!result) {
            return res.status(404).send('Story not found')
        }

        res.status(201).json(result)
    } catch (err) {
        logger.error('Failed to add comment', err)
        res.status(500).send('Failed to add comment')
    }
}