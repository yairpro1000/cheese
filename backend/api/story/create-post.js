import { ObjectId } from 'mongodb'
import { dbService } from '../../services/db.service.js'
import { logger } from '../../services/logger.service.js'
import { storyService } from './story.service.js'

function invalidMedia(item) {
    if (!['image', 'video'].includes(item?.type)) return 'Expected an image or video'
    if (typeof item.url !== 'string' || !URL.canParse(item.url)) return 'Invalid media URL'
    const url = new URL(item.url)
    if (url.origin !== 'https://res.cloudinary.com' || url.username || url.password) {
        return 'Expected a secure Cloudinary URL'
    }
    const [, cloud, type, delivery, ...path] = url.pathname.split('/')
    if (!cloud || type !== item.type || delivery !== 'upload' || !path.at(-1)) {
        return 'Cloudinary upload path must match the media type and include an asset'
    }
}

function reject(status, message) {
    throw Object.assign(new Error(message), { status })
}

export async function addStory(req, res) {
    const id = req.loggedinUser?._id
    const { txt = '', media } = req.body ?? {}
    logger.info('story.create.validate', {
        captionLength: typeof txt === 'string' ? txt.length : null,
        mediaCount: Array.isArray(media) ? media.length : null
    })
    if (typeof id !== 'string' || !ObjectId.isValid(id)) reject(401, 'Invalid account ID in login token')
    if (typeof txt !== 'string' || txt.length > 2200) reject(400, 'Caption must be text up to 2,200 characters')
    if (!Array.isArray(media) || !media.length || media.length > 10) reject(400, 'Choose 1 to 10 photos or videos')
    for (const [index, item] of media.entries()) {
        const reason = invalidMedia(item)
        if (reason) reject(400, 'Item ' + (index + 1) + ': ' + reason)
    }
    logger.info('story.create.valid', { mediaCount: media.length })

    logger.info('story.create.author.check', { id })
    const users = await dbService.getCollection('user')
    const author = await users.findOne({ _id: new ObjectId(id) },
        { projection: { username: 1, fullname: 1, imgUrl: 1 } })
    if (!author) reject(401, 'Account in login token no longer exists')
    logger.info('story.create.author.found', { id })

    const story = await storyService.add({
        txt: txt.trim(),
        media: media.map(({ type, url }) => ({ type, url })),
        by: { ...author, _id: id },
        createdAt: Date.now(),
        tags: [], taggedUsers: [], isPinned: false,
        isReel: media.length === 1 && media[0].type === 'video',
        likedBy: [], commentsCount: 0
    })
    res.status(201).json(story)
}

// Mounted after the router so JSON parser failures also get the same envelope.
export function createPostError(err, req, res, next) {
    if (req.method !== 'POST' || req.path !== '/' || res.headersSent) return next(err)
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    const reason = err.type === 'entity.parse.failed' ? 'Invalid JSON' : err.message
    logger.error('story.create.failed', { status, reason })
    res.status(status).json({ error: status === 500 ? 'Could not save post' : reason })
}
