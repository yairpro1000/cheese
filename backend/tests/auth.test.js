import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { ObjectId } from 'mongodb'
import bcrypt from 'bcrypt'
import { authRoutes } from '../api/auth/auth.routes.js'
import { authError } from '../api/auth/auth.controller.js'
import { authService } from '../api/auth/auth.service.js'
import { dbService } from '../services/db.service.js'
import { logger } from '../services/logger.service.js'

test('auth checks real bcrypt hashes, returns following, and logs safe failure reasons', async t => {
    const logs = []
    for (const level of ['info', 'warn', 'error']) {
        t.mock.method(logger, level, (event, data) => logs.push({ event, ...data }))
    }
    let account
    const users = {
        findOne: ({ username }) => username === account?.username ? account : null,
        insertOne(user) {
            user._id = new ObjectId()
            account = user
            return { insertedId: user._id }
        }
    }
    t.mock.method(dbService, 'getCollection', async () => users)
    const app = express()
    const origin = 'http://localhost:5173'
    app.use(cors({ origin, credentials: true }), cookieParser(), express.json())
    app.use('/api/auth', authRoutes, authError)
    const server = app.listen(0, '127.0.0.1')
    t.after(() => server.close())
    await new Promise(resolve => server.once('listening', resolve))
    async function post(route, data, status, reason) {
        const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/' + route, {
            method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
            body: typeof data === 'string' ? data : JSON.stringify(data)
        })
        assert.equal(res.status, status)
        assert.equal(res.headers.get('access-control-allow-origin'), origin)
        const result = await res.json()
        const cookie = res.headers.get('set-cookie')
        if (status >= 400) {
            assert.deepEqual(Object.keys(result), ['error'])
            assert.equal(cookie, null)
            assert.ok(logs.some(l => l.reason === reason), reason)
        } else {
            assert.ok(!('password' in result))
            assert.match(cookie, /HttpOnly/)
        }
        return { result, cookie }
    }
    const credentials = { username: 'maya', password: 'test-pass-for-maya', fullname: 'Maya R', isAdmin: true }
    await post('login', '{', 400, 'entity.parse.failed')
    await post('login', { username: 'maya' }, 422, 'Enter a password.')
    await post('signup', { ...credentials, password: 'x'.repeat(73) }, 422, 'Password must be at most 72 bytes.')
    const unknown = await post('login', credentials, 401, 'Username not found')
    const created = await post('signup', credentials, 201)
    assert.equal(created.result.isAdmin, false)
    assert.deepEqual(created.result.following, [])
    assert.ok(await bcrypt.compare(credentials.password, account.password))
    await post('signup', credentials, 409, 'Username already taken.')
    const wrong = await post('login', { ...credentials, password: 'wrong' }, 401, 'Password mismatch')
    assert.deepEqual(wrong.result, unknown.result)
    account.following.push({ _id: String(new ObjectId()), username: 'leo' })
    const loggedIn = await post('login', credentials, 200)
    assert.deepEqual(loggedIn.result.following, account.following)
    const token = decodeURIComponent(loggedIn.cookie.split(';')[0].slice('loginToken='.length))
    assert.equal(authService.validateToken(token)._id, created.result._id)
    assert.ok(logs.some(l => l.event === 'auth.password.verified'))
    assert.ok(!JSON.stringify(logs).includes(credentials.password))
    assert.ok(!JSON.stringify(logs).includes(account.password))
    const cleared = await post('logout', {}, 200)
    assert.match(cleared.cookie, /^loginToken=;/)
    users.findOne = () => { throw new Error('test database unavailable') }
    const failed = await post('login', credentials, 500, 'test database unavailable')
    assert.ok(!failed.result.error.includes('database'))
})
