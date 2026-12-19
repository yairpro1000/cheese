import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { ObjectId } from 'mongodb'
import { authService } from '../api/auth/auth.service.js'
import { storyRoutes } from '../api/story/story.routes.js'
import { createPostError } from '../api/story/create-post.js'
import { setupAsyncLocalStorage } from '../middlewares/setupAls.middleware.js'
import { dbService } from '../services/db.service.js'
import { logger } from '../services/logger.service.js'
import { config } from '../config/index.js'

test('create post validates the session and uploads, saves an ordered post and explains errors', async t => {
    const logs = []
    for (const level of ['info', 'warn', 'error']) {
        t.mock.method(logger, level, (event, data) => logs.push({ event, ...data }))
    }
    const oldGuestMode = config.isGuestMode
    config.isGuestMode = true
    t.after(() => { config.isGuestMode = oldGuestMode })
    const author = { _id: new ObjectId(), username: 'ada', fullname: 'Ada', imgUrl: 'avatar' }
    const insertedId = new ObjectId()
    let inserted
    const stories = { insertOne(doc) { inserted = doc; return { insertedId } } }
    const users = { findOne: ({ _id }) => _id.equals(author._id) ? author : null }
    t.mock.method(dbService, 'getCollection', async name => name === 'user' ? users : stories)

    const app = express()
    const origin = 'http://localhost:5173'
    app.use(cors({ origin, credentials: true }), cookieParser(), express.json(), setupAsyncLocalStorage)
    app.use('/api/story', storyRoutes, createPostError)
    const server = app.listen(0, '127.0.0.1')
    t.after(() => server.close())
    await new Promise(resolve => server.once('listening', resolve))
    const cookie = id => 'loginToken=' + authService.getLoginToken({ _id: String(id) })
    const media = ['image', 'video'].map(type => ({ type, url: 'https://res.cloudinary.com/demo/' + type + '/upload/v1/file' }))
    const body = { txt: '  Hello  ', media, by: { username: 'fake' }, commentsCount: 12 }
    async function post(data, status, token = cookie(author._id)) {
        const firstLog = logs.length
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/story', {
            method: 'POST', headers: { origin, cookie: token, 'Content-Type': 'application/json' },
            body: typeof data === 'string' ? data : JSON.stringify(data)
        })
        assert.equal(response.status, status)
        assert.equal(response.headers.get('access-control-allow-origin'), origin)
        const result = await response.json()
        if (status >= 400) {
            assert.deepEqual(Object.keys(result), ['error'])
            if (status < 500) assert.ok(logs.slice(firstLog).some(l => l.reason === result.error), result.error)
        }
        return result
    }
    await post(body, 401, '')
    await post(body, 401, 'loginToken=bad')
    assert.deepEqual(logs.filter(l => l.event === 'story.create.auth.denied' && l.guestMode && l.strict)
        .map(l => l.reason), ['Missing login token', 'Invalid login token'])
    await post(body, 401, cookie('bad-id'))
    await post(body, 401, cookie(new ObjectId()))
    await post('{', 400)
    await post({ ...body, txt: 'x'.repeat(2201) }, 400)
    for (const invalid of [[], Array(11).fill(media[0]), [{ type: 'image', url: 'bad' }],
        [{ ...media[0], type: 'video' }], [{ type: 'video', url: 'https://example.org/demo/video/upload/file' }]]) {
        await post({ media: invalid }, 400)
    }
    assert.equal(inserted, undefined)
    const saved = await post(body, 201)
    assert.equal(saved._id, String(insertedId))
    assert.deepEqual(saved.by, { ...author, _id: String(author._id) })
    assert.equal(inserted.txt, 'Hello')
    assert.deepEqual(inserted.media, media)
    assert.equal(inserted.commentsCount, 0)
    assert.deepEqual(inserted.likedBy, [])
    assert.ok(inserted.createdAt)
    assert.ok(logs.some(l => l.event === 'story.create.inserted' && l.insertedId === insertedId))
    stories.insertOne = () => { throw new Error('test insert offline') }
    assert.deepEqual(await post(body, 500), { error: 'Could not save post' })
    assert.ok(logs.some(l => l.event === 'story.create.failed' && l.reason === 'test insert offline'))
})
