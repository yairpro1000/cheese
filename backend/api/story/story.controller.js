import { readPage } from '../../services/pagination.service.js'
import { logger } from '../../services/logger.service.js'
import { storyService } from './story.service.js'

export async function getStorys(req, res) {
    const { txt = '', sortField, sortDir = 1, pageIdx, authorId, taggedId, savedBy } = req.query
    const stories = await storyService.query({
        page: readPage('story', req.query),
        txt, sortField, sortDir, pageIdx, authorId, taggedId, savedBy, viewerId: req.loggedinUser?._id
    })
    res.json(stories)
}

export async function getStoryById(req, res) {
    res.json(await storyService.getById(req.params.id))
}

export { addStory } from './create-post.js'

export async function updateStory(req, res) {
    res.json(await storyService.update(req.params.id, req.loggedinUser._id, req.body))
}

export async function removeStory(req, res) {
    res.json(await storyService.remove(req.params.id, req.loggedinUser._id))
}

export async function addStoryMsg(req, res) {
    const { loggedinUser } = req

    try {
        const storyId = req.params.id
        const msg = {
            txt: req.body.txt,
            by: loggedinUser,
        }
        const savedMsg = await storyService.addStoryMsg(storyId, msg)
        res.json(savedMsg)
    } catch (err) {
        logger.error('Failed to add story msg', err)
        res.status(400).send({ err: 'Failed to add story msg' })
    }
}

export async function removeStoryMsg(req, res) {
    try {
        const { id: storyId, msgId } = req.params

        const removedId = await storyService.removeStoryMsg(storyId, msgId)
        res.send(removedId)
    } catch (err) {
        logger.error('Failed to remove story msg', err)
        res.status(400).send({ err: 'Failed to remove story msg' })
    }
}

export async function addStoryLike(req, res) {
    const { loggedinUser } = req
    const storyId = req.params.id

    if (!loggedinUser?._id) {
        return res.status(401).send('Not authenticated')
    }

    try {
        const story = await storyService.addStoryLike(storyId, loggedinUser)

        if (!story) return res.status(404).send('Story not found')

        res.json(story)
    } catch (err) {
        logger.error('Failed to like story', err)
        res.status(500).send('Failed to like story')
    }
}

export async function removeStoryLike(req, res) {
    const { loggedinUser } = req
    const storyId = req.params.id

    if (!loggedinUser?._id) {
        return res.status(401).send('Not authenticated')
    }

    try {
        const story = await storyService.removeStoryLike(storyId, loggedinUser._id)

        if (!story) return res.status(404).send('Story not found')

        res.json(story)
    } catch (err) {
        logger.error('Failed to unlike story', err)
        res.status(500).send('Failed to unlike story')
    }
}