import { ObjectId } from 'mongodb'
import { dbService } from '../../services/db.service.js'
import { logger } from '../../services/logger.service.js'
import { storyService } from './story.service.js'

function validMedia(item) {
    if (!['image', 'video'].includes(item?.type) || typeof item.url !== 'string') return false
    try {
        const url = new URL(item.url)
        return url.origin === 'https://res.cloudinary.com' &&
            url.pathname.split('/')[2] === item.type && url.pathname.split('/')[3] === 'upload'
    } catch {
        return false
    }
}

export async function addStory(req, res) {
    const id = req.loggedinUser?._id
    if (!ObjectId.isValid(id)) return res.status(401).json({ err: 'Sign in to share.' })
    const { txt = '', media } = req.body || {}
    if (typeof txt !== 'string' || txt.length > 2200 || !Array.isArray(media) ||
        !media.length || media.length > 10 || !media.every(validMedia)) {
        return res.status(400).json({ err: 'Invalid caption or media.' })
    }
    try {
        const users = await dbService.getCollection('user')
        const author = await users.findOne({ _id: new ObjectId(id) },
            { projection: { username: 1, fullname: 1, imgUrl: 1 } })
        if (!author) return res.status(401).json({ err: 'Unknown user.' })
        const story = await storyService.add({
            txt: txt.trim(),
            media: media.map(({ type, url }) => ({ type, url })),
            by: { ...author, _id: String(author._id) },
            createdAt: Date.now(),
            tags: [], likedBy: [], commentsCount: 0
        })
        res.status(201).json(story)
    } catch (err) {
        logger.error('Failed to create post', err)
        res.status(500).json({ err: 'Could not save post.' })
    }
}
