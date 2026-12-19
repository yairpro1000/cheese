import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { MongoClient, ObjectId } from 'mongodb'
import { authService } from '../api/auth/auth.service.js'
import { commentRoutes, commentError } from '../api/comment/comment.routes.js'
import { setupAsyncLocalStorage } from '../middlewares/setupAls.middleware.js'
import { dbService } from '../services/db.service.js'
import { logger } from '../services/logger.service.js'
import { config } from '../config/index.js'

test('comment HTTP behavior and diagnostics', async t => {
    const logs = []
    for (const level of ['info', 'warn', 'error']) {
        t.mock.method(logger, level, (event, data) => logs.push({ event, ...data }))
    }
    t.mock.method(dbService, 'getCollection', async () => { throw new Error('test database offline') })
    const app = express()
    const origin = 'http://localhost:5173'
    app.use(cors({ origin, credentials: true }), cookieParser(), express.json(), setupAsyncLocalStorage)
    app.use('/api/comment', commentRoutes, commentError)
    const server = app.listen(0, '127.0.0.1')
    t.after(() => server.close())
    await new Promise(resolve => server.once('listening', resolve))
    const url = 'http://127.0.0.1:' + server.address().port + '/api/comment'
    const user = { _id: 'tester', username: 'tester', fullname: 'Test User' }
    const cookie = 'loginToken=' + authService.getLoginToken(user)
    const storyId = new ObjectId().toString()
    const body = { storyId, txt: ' Test ', by: { _id: 'spoof' } }

    async function request(method, path, status, data, token = cookie) {
        const response = await fetch(url + path, {
            method, headers: { origin, cookie: token, 'Content-Type': 'application/json' },
            body: typeof data === 'string' ? data : JSON.stringify(data)
        })
        assert.equal(response.status, status)
        assert.equal(response.headers.get('access-control-allow-origin'), origin)
        const result = await response.json()
        if (status >= 400) {
            assert.deepEqual(Object.keys(result), ['error'])
            assert.ok(result.error)
        }
        return result
    }

    const guestMode = config.isGuestMode
    config.isGuestMode = true
    t.after(() => { config.isGuestMode = guestMode })
    for (const method of ['PUT', 'DELETE', 'POST']) {
        await request(method, method === 'POST' ? '' : '/' + storyId + '/like', 401, {}, '')
    }
    assert.equal(logs.filter(log => log.event === 'comment.auth.denied' && log.guestMode &&
        log.reason === 'Missing login token').length, 3)
    await request('POST', '', 401, body, 'loginToken=invalid')
    await request('POST', '', 400, '{')
    await request('POST', '', 400, { ...body, txt: '  ' })
    await request('PUT', '/bad/like', 400)
    await request('POST', '', 400, { ...body, parentCommentId: 'bad' })
    await request('GET', '?storyId=' + storyId, 500)
    for (const reason of ['Invalid login token', 'Comment cannot be empty', 'Invalid comment ID',
        'Invalid parent comment ID', 'test database offline']) {
        assert.ok(logs.some(log => log.reason === reason), reason)
    }

    await t.test('MongoDB threads, counts and concurrent likes', { skip: !process.env.COMMENT_TEST_URL }, async t => {
        const client = await MongoClient.connect(process.env.COMMENT_TEST_URL)
        const db = client.db('cheese_test_' + storyId)
        t.after(async () => {
            await db.dropDatabase()
            await client.close()
        })
        dbService.getCollection.mock.mockImplementation(name => db.collection(name))
        const other = new ObjectId()
        await db.collection('story').insertMany([{ _id: new ObjectId(storyId) }, { _id: other }])
        await request('PUT', '/' + storyId + '/like', 404)
        await request('POST', '', 404, { ...body, parentCommentId: storyId })
        const root = await request('POST', '', 201, body)
        assert.equal(root.comment.by.username, user.username)
        assert.equal(root.comment.txt, 'Test')
        const replyBody = { ...body, parentCommentId: root.comment._id }
        await request('POST', '', 422, { ...replyBody, storyId: other })
        assert.ok(logs.some(log => log.reason === 'Parent belongs to another story'))
        const reply = await request('POST', '', 201, replyBody)
        const nested = await request('POST', '', 201, { ...body, parentCommentId: reply.comment._id })
        assert.equal(nested.comment.parentCommentId, root.comment._id)
        assert.equal(nested.commentsCount, 3)
        for (const { comment } of [root, reply]) {
            const path = '/' + comment._id + '/like'
            await Promise.all([1, 2, 3].map(() => request('PUT', path, 200, { _id: 'spoof' })))
            const list = await request('GET', '?storyId=' + storyId, 200)
            assert.deepEqual(list.find(item => item._id === comment._id).likedBy.map(u => u._id), [user._id])
            assert.deepEqual((await request('DELETE', path, 200)).likedBy, [])
        }
        assert.ok(logs.some(log => log.event === 'comment.like.result' && !log.changed))
        assert.deepEqual(await request('GET', '?storyId=' + other, 200), [])
    })
})
