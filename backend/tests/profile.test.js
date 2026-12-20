import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { ObjectId, MongoClient } from 'mongodb'
import { dbService } from '../services/db.service.js'
import { logger } from '../services/logger.service.js'
import { authService } from '../api/auth/auth.service.js'
import { commentRoutes, commentError } from '../api/comment/comment.routes.js'
import { commentService } from '../api/comment/comment.service.js'
import { storyRoutes } from '../api/story/story.routes.js'
import { userRoutes } from '../api/user/user.routes.js'
import { resourceError } from '../middlewares/resource.middleware.js'
import { setupAsyncLocalStorage } from '../middlewares/setupAls.middleware.js'
import seed from '../cheese-seed-comments.cjs'

async function fixture(t) {
    const logs = []
    for (const level of ['info', 'warn', 'error']) {
        t.mock.method(logger, level, (event, data) => logs.push({ event, ...data }))
    }
    const origin = 'http://localhost:5173'
    const app = express()
    app.use(cors({ origin, credentials: true }), cookieParser(), express.json(), setupAsyncLocalStorage)
    app.use('/comment', commentRoutes, commentError)
    app.use('/story', storyRoutes, resourceError('story'))
    app.use('/user', userRoutes, resourceError('profile'))
    const server = app.listen(0, '127.0.0.1')
    t.after(() => server.close())
    await new Promise(resolve => server.once('listening', resolve))
    async function request(method, path, actor, status, body) {
        const firstLog = logs.length
        const cookie = actor ? 'loginToken=' + authService.getLoginToken({ _id: actor }) : ''
        const response = await fetch('http://127.0.0.1:' + server.address().port + path, {
            method, headers: { cookie, origin, 'Content-Type': 'application/json' },
            body: typeof body === 'string' ? body : JSON.stringify(body)
        })
        const data = await response.json()
        assert.equal(response.status, status, JSON.stringify(data).slice(0, 140))
        assert.equal(response.headers.get('access-control-allow-origin'), origin)
        if (status >= 400) {
            assert.deepEqual(Object.keys(data), ['error'])
            if (status !== 500) assert.ok(logs.slice(firstLog).some(log => log.reason === data.error), data.error)
        }
        return data
    }
    return { logs, request }
}

test('post permissions use the stored author and return structured errors', async t => {
    const { logs, request } = await fixture(t)
    const owner = String(new ObjectId())
    const other = String(new ObjectId())
    const key = new ObjectId()
    const story = { _id: key, by: { _id: owner }, txt: 'Original' }
    const col = {
        findOne: async ({ _id }) => key.equals(_id) ? story : null,
        findOneAndUpdate: async (filter, update) => {
            assert.deepEqual(filter, { _id: key, 'by._id': owner })
            assert.deepEqual(update.$set, { txt: 'Updated' })
            return { ...story, ...update.$set }
        },
        deleteOne: async () => ({ deletedCount: 0 })
    }
    t.mock.method(dbService, 'getCollection', async () => col)
    const path = '/story/' + key
    await request('PUT', path, null, 401, {})
    await request('PUT', path, owner, 400, '{')
    await request('DELETE', '/story/bad', owner, 400)
    await request('DELETE', '/story/' + new ObjectId(), owner, 404)
    await request('PUT', path, other, 403, { by: { _id: other }, txt: 'Spoof' })
    await request('DELETE', path, other, 403)
    await request('PUT', path, owner, 422, { txt: 'a'.repeat(2201) })
    await request('PUT', path, owner, 200, { txt: ' Updated ', by: { _id: other }, likedBy: [other] })
    await request('DELETE', path, owner, 409)
    await request('PUT', '/user/' + other, owner, 403, { _id: owner })
    await request('PUT', '/user/' + owner, owner, 422, { website: 'javascript:void(0)' })
    await request('PUT', '/user/' + owner + '/follow', owner, 422)
    await request('GET', '/story?savedBy=' + other, owner, 403)
    await request('GET', '/story?savedBy=' + other, null, 401)
    col.findOne = () => { throw new Error('test offline') }
    await request('DELETE', path, owner, 500)
    assert.ok(logs.some(l => l.event === 'story.failed' && l.reason === 'test offline'))
    assert.ok(logs.some(l => l.event === 'story.owner.allowed'))
})

test('profile and post lifecycle in a disposable Mongo database', { skip: !process.env.PROFILE_TEST_URL }, async t => {
    const client = new MongoClient(process.env.PROFILE_TEST_URL, { serverSelectionTimeoutMS: 3000 })
    const db = client.db('cheese_profile_test_' + new ObjectId())
    t.after(async () => { try { await db.dropDatabase() } finally { await client.close() } })
    t.mock.method(dbService, 'getCollection', async name => db.collection(name))
    const { request, logs } = await fixture(t)
    const users = db.collection('user')
    const { insertedId } = await users.insertOne({ username: 'mia_demo', fullname: 'Mia Blake', isAdmin: false, password: 'existing' })
    await assert.rejects(seed.seedMongo(db, { passwordHash: 'mock' }), /Unrelated account/)
    await seed.seedMongo(db, { passwordHash: 'mock', reuseDemo: true })
    await seed.seedMongo(db, { passwordHash: 'mock' })
    assert.equal((await users.findOne({ _id: insertedId })).password, 'existing')
    const id = String(insertedId)
    const other = String((await users.findOne({ username: 'ben_demo' }))._id)
    const profile = await request('GET', '/user/' + id, other, 200)
    assert.equal(profile.postCount, 15)
    assert.ok(!('password' in profile || 'savedStoryIds' in profile))
    const grid = await request('GET', '/story?authorId=' + id, id, 200)
    assert.equal(grid.length, 15)
    assert.ok(grid[0].isPinned)
    assert.ok((await request('GET', '/story?taggedId=' + id, id, 200)).length)
    await request('PUT', '/user/' + id, id, 200, { bio: 'New bio', fullname: 'Test Mia', isAdmin: true })
    assert.equal((await users.findOne({ _id: insertedId })).isAdmin, false)
    const post = grid[0]._id
    assert.equal((await request('GET', '/story/' + post, null, 200)).by.fullname, 'Test Mia')
    await request('DELETE', '/user/' + other + '/follow', id, 200)
    for (let i = 0; i < 2; i++) await request('PUT', '/user/' + other + '/follow', id, 200)
    assert.equal((await request('GET', '/user/' + other, id, 200)).followers.filter(u => u._id === id).length, 1)
    await request('PUT', '/story/' + post, id, 200, { isPinned: false, txt: 'new' })
    await request('PUT', '/user/saved/' + post, other, 200)
    assert.ok((await request('GET', '/story?savedBy=' + other, other, 200)).some(s => s._id === post))
    await db.collection('comment').insertOne({ storyId: new ObjectId(post) })
    await request('DELETE', '/story/' + post, id, 200)
    assert.equal(await db.collection('comment').countDocuments({ storyId: new ObjectId(post) }), 0)
    assert.equal(await users.countDocuments({ savedStoryIds: post }), 0)
    assert.ok(logs.some(l => l.event === 'story.cleanup.done'))
})

test('pagination rejects malformed input and logs query failures with CORS', async t => {
    const { request, logs } = await fixture(t)
    const comments = '/comment?storyId=' + new ObjectId()
    t.mock.method(dbService, 'getCollection', async () => { throw Error('Database unavailable') })
    for (const path of ['/story?limit=0', '/story?limit=51', '/story?limit=1&cursor=bad',
        '/story?limit=5&authorId=x', '/story?limit=2&pageIdx=1',
        comments + '&limit=1.5', comments + '&limit=10&cursor=bad']) {
        const { error } = await request('GET', path, null, 400)
        assert.ok(logs.some(log => log.event === 'page.rejected' && log.reason === error))
    }
    for (const path of ['/story?limit=5', comments + '&limit=10']) {
        const start = logs.length
        await request('GET', path, null, 500)
        assert.ok(logs.slice(start).some(log => log.reason === 'Database unavailable'))
    }
})

test('feed and thread cursors preserve ordering across inserts and timestamp ties',
    { skip: !process.env.PROFILE_TEST_URL }, async t => {
        const client = new MongoClient(process.env.PROFILE_TEST_URL, { serverSelectionTimeoutMS: 3000 })
        const db = client.db('cheese_pages_test_' + new ObjectId())
        t.after(async () => { try { await db.dropDatabase() } finally { await client.close() } })
        t.mock.method(dbService, 'getCollection', async name => db.collection(name))
        const { request, logs } = await fixture(t)
        const get = path => request('GET', path, null, 200)
        const stories = db.collection('story')
        const comments = db.collection('comment')
        await commentService.ensureIndex()
        assert.ok(logs.some(log => log.event === 'comment.index.ready'))
        const rows = Array.from({ length: 50 }, () => ({ _id: new ObjectId(), txt: 'Post' }))
        await stories.insertMany(rows)
        const ids = []
        let cursor = null
        do {
            const page = await get('/story?limit=5' + (cursor ? '&cursor=' + cursor : ''))
            assert.equal(page.items.length, 5)
            ids.push(...page.items.map(item => item._id))
            if (!cursor) await stories.insertOne({ txt: 'New post' })
            cursor = page.nextCursor
            assert.ok(ids.length <= 50)
        } while (cursor)
        assert.deepEqual(ids, rows.map(row => String(row._id)).reverse())
        assert.equal((await get('/story')).length, 51)

        const storyId = rows[0]._id
        const path = '/comment?storyId=' + storyId
        const roots = Array.from({ length: 12 }, (_, i) => ({
            storyId, _id: new ObjectId(), parentCommentId: null, createdAt: i ? 100 : 90
        }))
        await comments.insertMany(roots)
        await comments.insertMany(roots.map(root => ({ storyId, parentCommentId: root._id, createdAt: 101 })))
        assert.equal((await get(path)).length, 24)
        const first = await get(path + '&limit=10')
        await comments.insertOne({ storyId, parentCommentId: null, createdAt: 102 })
        const second = await get(path + '&limit=10&cursor=' + first.nextCursor)
        assert.equal(second.nextCursor, null)
        assert.equal(first.items.length, 20)
        assert.equal(second.items.length, 4)
        for (const { items } of [first, second]) {
            const parents = items.filter(item => !item.parentCommentId).map(item => item._id)
            const replies = items.filter(item => item.parentCommentId).map(item => item.parentCommentId)
            assert.deepEqual(replies.sort(), parents.sort())
        }
        assert.deepEqual([...first.items, ...second.items].filter(item => !item.parentCommentId).map(item => item._id),
            roots.map(root => String(root._id)).reverse())
        assert.deepEqual(await get('/comment?storyId=' + new ObjectId() + '&limit=10'), { items: [], nextCursor: null })
        assert.ok(logs.some(log => log.event === 'comment.page.loaded' && log.branch === 'empty'))
        assert.ok(logs.some(log => log.event === 'story.page.loaded' && !log.hasMore))
    })
