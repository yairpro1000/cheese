import http from 'http'
import path from 'path'
import cors from 'cors'
import express from 'express'
import cookieParser from 'cookie-parser'

import { authError } from './api/auth/auth.controller.js'
import { authRoutes } from './api/auth/auth.routes.js'
import { userRoutes } from './api/user/user.routes.js'
import { reviewRoutes } from './api/review/review.routes.js'
import { carRoutes } from './api/car/car.routes.js'
import { createPostError } from './api/story/create-post.js'
import { storyRoutes } from './api/story/story.routes.js'
import { commentService } from './api/comment/comment.service.js'
import { commentRoutes, commentError } from './api/comment/comment.routes.js'
import { setupSocketAPI } from './services/socket.service.js'

import { resourceError } from './middlewares/resource.middleware.js'
import { setupAsyncLocalStorage } from './middlewares/setupAls.middleware.js'

const app = express()
const server = http.createServer(app)

// Express App Config
app.use(cookieParser())

if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve('public')))
} else {
    const corsOptions = {
        origin: [   'http://127.0.0.1:3000',
                    'http://localhost:3000',
                    'http://127.0.0.1:5173',
                    'http://localhost:5173'
                ],
        credentials: true
    }
    app.use(cors(corsOptions))
}
app.use(express.json())
app.all('*all', setupAsyncLocalStorage)

app.use('/api/auth', authRoutes, authError)
app.use('/api/user', userRoutes, resourceError('profile'))
app.use('/api/review', reviewRoutes)
app.use('/api/car', carRoutes)
app.use('/api/story', storyRoutes, createPostError, resourceError('story'))
app.use('/api/comment', commentRoutes)
app.use('/api/comment', commentError)

setupSocketAPI(server)

// Make every unhandled server-side-route match index.html
// so when requesting http://localhost:3030/unhandled-route... 
// it will still serve the index.html file
// and allow vue/react-router to take it from there

app.get('/*all', (req, res) => {
    res.sendFile(path.resolve('public/index.html'))
})

import { logger } from './services/logger.service.js'
const port = process.env.PORT || 3030

server.listen(port, () => {
    commentService.ensureIndex().catch(err => {
        logger.error('comment.index.failed', { reason: err.message, fallback: 'continue without index' })
    })
    logger.info('Server is running on port: ' + port)
})