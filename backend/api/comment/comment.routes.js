import express from 'express'
import { requireAuth } from '../../middlewares/requireAuth.middleware.js'
import { getComments, addComment } from './comment.controller.js'

const router = express.Router()

router.get('/', getComments)
router.post('/', requireAuth, addComment)

export const commentRoutes = router