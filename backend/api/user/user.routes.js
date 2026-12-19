import express from 'express'

import { requireAuth, requireAdmin } from '../../middlewares/requireAuth.middleware.js'

import { member, requestLog } from '../../middlewares/resource.middleware.js'
import { followUser, savePost, getUser, getUsers, deleteUser, updateUser } from './user.controller.js'

const router = express.Router()

router.use(requestLog('profile'))
router.get('/', getUsers)
router.get('/:id', getUser)
router.put('/:id', member('profile.edit'), updateUser)
router.put('/:id/follow', member('profile.follow'), followUser)
router.delete('/:id/follow', member('profile.follow'), followUser)
router.put('/saved/:id', member('profile.save'), savePost)
router.delete('/saved/:id', member('profile.save'), savePost)
router.delete('/:id', requireAuth, requireAdmin, deleteUser)

export const userRoutes = router