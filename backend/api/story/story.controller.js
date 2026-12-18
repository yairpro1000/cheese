import { logger } from '../../services/logger.service.js'
import { storyService } from './story.service.js'

export async function getStorys(req, res) {
    try {
        const filterBy = {
            txt: req.query.txt || '',
            sortField: req.query.sortField || '',
            sortDir: req.query.sortDir || 1,
            pageIdx: req.query.pageIdx,
        }
        const storys = await storyService.query(filterBy)
        res.json(storys)
    } catch (err) {
        logger.error('Failed to get stories', err)
        res.status(400).send({ err: 'Failed to get storys' })
    }
}

export async function getStoryById(req, res) {
    try {
        const storyId = req.params.id
        const story = await storyService.getById(storyId)
        res.json(story)
    } catch (err) {
        logger.error('Failed to get story', err)
        res.status(400).send({ err: 'Failed to get story' })
    }
}

export async function addStory(req, res) {
    const { loggedinUser, body } = req
    const story = {
        txt: body.txt,
        imgUrl: body.imgUrl
    }
    try {
        story.by = loggedinUser
        console.log('From story.controller:', loggedinUser)
        const addedStory = await storyService.add(story)
        res.json(addedStory)
    } catch (err) {
        logger.error('Failed to add story', err)
        res.status(400).send({ err: 'Failed to add story' })
    }
}

export async function updateStory(req, res) {
    const { loggedinUser, body: story } = req
    const { _id: userId, isAdmin } = loggedinUser

    if(!isAdmin && story.owner._id !== userId) {
        res.status(403).send('Not your story...')
        return
    }

    try {
        const updatedStory = await storyService.update(story)
        res.json(updatedStory)
    } catch (err) {
        logger.error('Failed to update story', err)
        res.status(400).send({ err: 'Failed to update story' })
    }
}

export async function removeStory(req, res) {
    try {
        const storyId = req.params.id
        const removedId = await storyService.remove(storyId)

        res.send(removedId)
    } catch (err) {
        logger.error('Failed to remove story', err)
        res.status(400).send({ err: 'Failed to remove story' })
    }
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