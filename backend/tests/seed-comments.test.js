import { existsSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ObjectId } from 'mongodb'
import seed from '../cheese-seed-comments.cjs'

test('seed writes match the story and comment services', async t => {
    const events = []
    t.mock.method(console, 'error', line => events.push(JSON.parse(line).event))
    // Capture bulk updates and emulate Mongo assigning IDs on insert.
    const rows = { user: new Map(), story: new Map(), comment: new Map() }
    const counts = new Map()
    function collection(name) {
        const docs = rows[name]
        return {
            collectionName: name,
            deleteMany(filter) {
                assert.deepEqual(filter, {})
                const deletedCount = docs.size
                docs.clear()
                return { deletedCount }
            },
            findOne: () => null,
            find: query => ({
                toArray: () => query.$or || query.comments ? [] :
                    query._cheeseSeedKey.$in.map(key => docs.get(key))
            }),
            bulkWrite(ops) {
                for (const { updateOne: { filter, update } } of ops) {
                    const key = filter._cheeseSeedKey
                    const doc = docs.get(key) || { _id: new ObjectId(), _cheeseSeedKey: key, ...update.$setOnInsert }
                    docs.set(key, Object.assign(doc, update.$set))
                }
            },
            aggregate: () => ({
                toArray: () => {
                    for (const { storyId } of docs.values()) counts.set(storyId, (counts.get(storyId) || 0) + 1)
                    return Array.from(counts, ([_id, count]) => ({ _id, count }))
                }
            })
        }
    }
    assert.deepEqual(await seed.seedMongo({ collection }, { passwordHash: 'test' }),
        { users: 103, stories: 50, comments: 254 })
    assert.deepEqual(events, ['seed.preflight.check', 'seed.preflight.passed'])
    const feed = [...rows.story.values()].sort((a, b) => b._id.toString().localeCompare(a._id.toString()))
    assert.deepEqual(feed.map(s => s.media), seed.generateSeed().stories.map(s => s.media))
    const comments = new Map(Array.from(rows.comment.values(), c => [c._id, c]))
    const stories = new Set(Array.from(rows.story.values(), s => s._id))
    let replies = 0
    for (const doc of [...rows.story.values(), ...comments.values()]) {
        assert.equal(typeof doc.by._id, 'string')
        assert.ok(doc.by.username)
        for (const like of doc.likedBy) {
            assert.deepEqual(Object.keys(like).sort(), ['_id', 'fullname', 'imgUrl'])
            assert.equal(typeof like._id, 'string')
        }
    }
    for (const story of rows.story.values()) {
        assert.ok(!('comments' in story))
        assert.equal(story.commentsCount, counts.get(story._id) || 0)
    }
    for (const comment of comments.values()) {
        assert.ok(stories.has(comment.storyId))
        assert.ok(!('replies' in comment))
        if (comment.parentCommentId === null) continue
        replies++
        const root = comments.get(comment.parentCommentId)
        assert.equal(root.parentCommentId, null)
        assert.equal(root.storyId, comment.storyId)
        assert.match(comment.txt, /^@\w+ /)
    }
    assert.equal(replies, 71)

    events.length = 0
    counts.clear()
    for (const docs of Object.values(rows)) docs.set('untagged', {})
    await seed.seedMongo({ collection }, { passwordHash: 'test', truncate: true })
    assert.deepEqual(events, ['seed.preflight.check',
        ...Array(3).fill(['seed.truncate.start', 'seed.truncate.done']).flat(), 'seed.preflight.passed'])
    assert.deepEqual(Object.values(rows).map(docs => docs.size), [103, 50, 254])
    assert.ok(Object.values(rows).every(docs => !docs.has('untagged')))
})

test('write rejects reserved databases with a diagnostic that omits credentials', () => {
    const script = fileURLToPath(new URL('../cheese-seed-comments.cjs', import.meta.url))
    const result = spawnSync(process.execPath, [script, '--write'], {
        env: { MONGO_DB: 'admin', MONGO_URL: 'mongodb://secret@example.invalid' }, encoding: 'utf8'
    })
    assert.equal(result.status, 1)
    assert.deepEqual(result.stderr.trim().split('\n').map(line => JSON.parse(line)), [
        { event: 'seed.config.check', hasUri: true, dbName: 'admin', truncate: false },
        { event: 'seed.failed', reason: 'Reserved MONGO_DB: admin' }
    ])
})

test('profiles, mentions and alternating carousel sizes use the new seed format', () => {
    const { users, stories, comments } = seed.generateSeed()
    assert.equal(stories.length, 50)
    assert.deepEqual(stories.slice(0, 7).map(s => s.tags[1]),
        ['swings', 'portraits', 'training', 'interview', 'portraits', 'training', 'yoga'])
    assert.equal(users[0].username, 'maya_rossi')
    for (const user of users) {
        assert.ok(!user.username.startsWith('cheese_'))
        assert.equal(user.imgUrl, 'https://i.pravatar.cc/150?u=' + user.username)
    }
    for (const comment of comments) assert.doesNotMatch(comment.txt, /@cheese_/)
    stories.forEach(({ media }, i) => assert.equal(media.length, i % 2 ? 5 : 1))
    const videos = stories.flatMap(s => s.media).filter(item => item.type === 'video')
    assert.equal(videos.length, 8)
    assert.equal(new Set(videos.map(v => v.url)).size, 8)
    for (const video of videos) {
        assert.match(video.url, /^\/seed\/videos\/[a-z]+\.mp4$/)
        assert.equal(video.posterUrl, video.url.replace('.mp4', '.jpg'))
        for (const path of [video.url, video.posterUrl]) {
            assert.ok(existsSync(new URL('../../frontend-react/public' + path, import.meta.url)), path)
        }
    }
    for (const item of stories.flatMap(s => s.media).filter(m => m.type === 'image')) {
        const url = new URL(item.url)
        if (url.hostname === 'images.pexels.com') {
            assert.equal(url.searchParams.get('w'), '900')
            assert.equal(url.searchParams.get('h'), '1200')
        } else assert.ok(url.pathname.endsWith('/900/1200'))
    }
})

test('truncate requires an explicit write, even when mixed with preview modes', () => {
    const script = fileURLToPath(new URL('../cheese-seed-comments.cjs', import.meta.url))
    for (const args of [[], ['--json'], ['--dry-run'], ['--write', '--dry-run'], ['--write', '--truncate']]) {
        const result = spawnSync(process.execPath, [script, '--truncate', ...args], { env: {}, encoding: 'utf8' })
        assert.equal(result.status, 1)
        assert.deepEqual(JSON.parse(result.stderr), {
            event: 'seed.failed', reason: '--truncate requires --write and cannot be combined with other modes.'
        })
    }
})

test('truncate stops on a collection failure and logs the target and reason', async t => {
    const logs = []
    t.mock.method(console, 'error', line => logs.push(JSON.parse(line)))
    const db = {
        databaseName: 'test',
        collection: collectionName => ({
            collectionName,
            deleteMany() { throw new Error('delete denied') }
        })
    }
    await assert.rejects(seed.seedMongo(db, { truncate: true, commentCollection: 'threads' }), /delete denied/)
    assert.deepEqual(logs.map(log => log.event), ['seed.preflight.check', 'seed.truncate.start', 'seed.truncate.failed'])
    assert.deepEqual(logs.at(-1), {
        event: 'seed.truncate.failed', dbName: 'test', collection: 'threads', reason: 'delete denied'
    })
})

test('gym and people posts mix single photos and distinct five-photo carousels', () => {
    const { stories } = seed.generateSeed()
    for (const tag of ['gym', 'people']) {
        const posts = stories.filter(s => s.tags.includes(tag))
        assert.ok(posts.length >= 10)
        assert.ok(posts.some(s => s.media.length === 1))
        assert.ok(posts.some(s => s.media.length === 5))
        assert.ok(new Set(posts.map(s => s.media[0].url)).size >= 10)
        for (const { media } of posts) {
            assert.equal(new Set(media.map(item => item.url)).size, media.length)
            assert.ok(media.every(item => item.type === 'image' && new URL(item.url).hostname === 'images.pexels.com'))
        }
    }
})

test('featured profiles have distinct grids with pinned, tagged and reel content', () => {
    const { users, stories } = seed.generateSeed()
    for (const [username, count] of Object.entries({ mia_demo: 15, ben_demo: 12, zoe_demo: 9 })) {
        const profile = users.find(u => u.username === username)
        assert.ok(profile.bio && profile.category && profile.website)
        const grid = stories.filter(s => s.by.username === username)
        assert.equal(grid.length, count)
        assert.equal(grid.filter(s => s.isPinned).length, 1)
        assert.ok(grid.some(s => s.isReel))
        assert.ok(stories.some(s => s.taggedUsers.some(tag => tag.username === username)))
        assert.equal(profile.following.length, 14)
        for (const person of profile.following) {
            assert.ok(users.find(u => u.username === person.username).followers.some(f => f.username === username))
        }
    }
})
