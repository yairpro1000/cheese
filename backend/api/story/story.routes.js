import express from 'express'

import { requireAuth } from '../../middlewares/requireAuth.middleware.js'
import { member, requestLog } from '../../middlewares/resource.middleware.js'

import { getStorys, getStoryById, addStory, updateStory, removeStory, addStoryMsg, removeStoryMsg, addStoryLike, removeStoryLike } from './story.controller.js'

const router = express.Router()

router.use(requestLog('story'))
router.get('/', (req, res, next) => {
    if (req.query.savedBy !== undefined) return member('story.saved')(req, res, next)
    next()
}, getStorys)
router.get('/:id', getStoryById)
router.post('/', member('story.create'), addStory)
router.put('/:id', member('story.edit'), updateStory)
router.delete('/:id', member('story.delete'), removeStory)

router.put('/:id/like', requireAuth, addStoryLike)
router.delete('/:id/like', requireAuth, removeStoryLike)

router.post('/:id/msg', requireAuth, addStoryMsg)
router.delete('/:id/msg/:msgId', requireAuth, removeStoryMsg)

export const storyRoutes = router