import express from 'express'

import { requireAuth } from '../../middlewares/requireAuth.middleware.js'
import { log } from '../../middlewares/logger.middleware.js'

import { getStorys, getStoryById, addStory, updateStory, removeStory, addStoryMsg, removeStoryMsg, addStoryLike, removeStoryLike } from './story.controller.js'

const router = express.Router()

// We can add a middleware for the entire router:
// router.use(requireAuth)

router.get('/', log, getStorys)
router.get('/:id', log, getStoryById)
router.post('/', (req, res, next) => requireAuth(req, res, next, true, 'story.create'), addStory)
router.put('/:id', requireAuth, updateStory)
router.delete('/:id', requireAuth, removeStory)

router.put('/:id/like', requireAuth, addStoryLike)
router.delete('/:id/like', requireAuth, removeStoryLike)

router.post('/:id/msg', requireAuth, addStoryMsg)
router.delete('/:id/msg/:msgId', requireAuth, removeStoryMsg)

export const storyRoutes = router