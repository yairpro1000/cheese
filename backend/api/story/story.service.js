import { ObjectId } from 'mongodb'

import { logger } from '../../services/logger.service.js'
import { makeId } from '../../services/util.service.js'
import { dbService } from '../../services/db.service.js'
import { fail, objectId } from '../../middlewares/resource.middleware.js'

const PAGE_SIZE = 3

export const storyService = {
    remove,
    query,
    getById,
    add,
    update,
    addStoryMsg,
    removeStoryMsg,
    addStoryLike,
    removeStoryLike,
}

async function query(filterBy = { txt: '' }) {
    try {
        const criteria = await _buildCriteria(filterBy)
        const sort = _buildSort(filterBy)

        const collection = await dbService.getCollection('story')
        const { page } = filterBy
        if (page?.before) criteria._id = { $lt: page.before }
        const storyCursor = collection.find(criteria, { sort })
        if (page) {
            const rows = await storyCursor.limit(page.limit + 1).toArray()
            const items = rows.slice(0, page.limit)
            const hasMore = rows.length > page.limit
            logger.info('story.page.loaded', { count: items.length, hasMore })
            return { items, nextCursor: hasMore ? String(items.at(-1)._id) : null }
        }

        if (filterBy.pageIdx !== undefined) {
            storyCursor.skip(filterBy.pageIdx * PAGE_SIZE).limit(PAGE_SIZE)
        }

        const storys = storyCursor.toArray()
        return storys
    } catch (err) {
        logger.error('cannot find storys', err)
        throw err
    }
}

async function getById(storyId) {
    const _id = objectId(storyId, 'post ID')
    const collection = await dbService.getCollection('story')
    logger.info('story.lookup', { storyId })
    const story = await collection.findOne({ _id })
    if (!story) fail(404, 'Post not found')
    logger.info('story.found', { storyId })
    return story
}

async function ownedPost(storyId, actorId) {
    const story = await getById(storyId)
    const context = { storyId, actorId, authorId: story.by?._id }
    logger.info('story.owner.check', context)
    if (String(story.by?._id) !== actorId) fail(403, 'Only the post author can change this post')
    logger.info('story.owner.allowed', context)
    // Repeat the ownership condition on the write in case the post changed.
    return { _id: story._id, 'by._id': story.by._id }
}

async function remove(storyId, actorId) {
    const filter = await ownedPost(storyId, actorId)
    const collection = await dbService.getCollection('story')
    logger.info('story.delete.start', { storyId })
    const result = await collection.deleteOne(filter)
    if (!result.deletedCount) fail(409, 'Post changed before deletion. Refresh and try again.')
    logger.info('story.delete.done', { storyId })
    // The post is gone even if a secondary cleanup operation fails.
    logger.info('story.cleanup.start', { storyId })
    const results = await Promise.allSettled([
        dbService.getCollection('comment').then(c => c.deleteMany({ storyId: filter._id })),
        dbService.getCollection('user').then(c => c.updateMany({
            $or: [{ savedStoryIds: storyId }, { likedStoryIds: storyId }]
        }, { $pull: { savedStoryIds: storyId, likedStoryIds: storyId } }))
    ])
    results.forEach((result, i) => {
        const context = { storyId, collection: i ? 'user' : 'comment' }
        if (result.status === 'rejected') {
            logger.error('story.cleanup.failed', { ...context, reason: result.reason.message })
        } else logger.info('story.cleanup.done', { ...context, count: result.value.deletedCount ?? result.value.modifiedCount })
    })
    return { _id: storyId, cleanupPending: results.some(r => r.status === 'rejected') }
}

async function update(storyId, actorId, changes) {
    const filter = await ownedPost(storyId, actorId)
    const { txt, isPinned } = changes ?? {}
    const fields = {}
    logger.info('story.edit.check', { storyId, caption: txt !== undefined, pin: isPinned !== undefined })
    if (txt !== undefined) {
        if (typeof txt !== 'string' || txt.length > 2200) fail(422, 'Caption must be text up to 2,200 characters')
        fields.txt = txt.trim()
    }
    if (isPinned !== undefined) {
        if (typeof isPinned !== 'boolean') fail(422, 'Invalid pin setting')
        fields.isPinned = isPinned
    }
    if (!Object.keys(fields).length) fail(422, 'Provide a caption or pin setting')
    logger.info('story.edit.valid', { storyId, fields: Object.keys(fields) })
    const collection = await dbService.getCollection('story')
    const updated = await collection.findOneAndUpdate(filter, { $set: fields }, { returnDocument: 'after' })
    if (!updated) fail(409, 'Post changed before editing. Refresh and try again.')
    logger.info('story.edit.saved', { storyId })
    return updated
}

async function add(story) {
    try {
        const collection = await dbService.getCollection('story')
        story.commentsCount = 0
        logger.info('story.create.insert', { mediaCount: story.media.length })
        const { insertedId } = await collection.insertOne(story)
        logger.info('story.create.inserted', { insertedId })
        return { ...story, _id: insertedId }
    } catch (err) {
        logger.error('story.create.insert.failed', { reason: err.message })
        throw err
    }
}

async function addStoryMsg(storyId, msg) {
    try {
        const criteria = { _id: ObjectId.createFromHexString(storyId) }
        msg.id = makeId()

        const collection = await dbService.getCollection('story')
        await collection.updateOne(criteria, { $push: { msgs: msg } })

        return msg
    } catch (err) {
        logger.error(`cannot add story msg ${storyId}`, err)
        throw err
    }
}

async function removeStoryMsg(storyId, msgId) {
    try {
        const criteria = { _id: ObjectId.createFromHexString(storyId) }

        const collection = await dbService.getCollection('story')
        await collection.updateOne(criteria, { $pull: { msgs: { id: msgId } } })

        return msgId
    } catch (err) {
        logger.error(`cannot remove story msg ${storyId}`, err)
        throw err
    }
}

async function addStoryLike(storyId, user) {
    const collection = await dbService.getCollection('story')

    const criteria = {
        _id: ObjectId.createFromHexString(storyId),
        'likedBy._id': { $ne: user._id }
    }

    const miniUser = {
        _id: user._id,
        fullname: user.fullname,
        imgUrl: user.imgUrl
    }

    await collection.updateOne(criteria, {
        $push: { likedBy: miniUser }
    })

    return collection.findOne({ _id: criteria._id })
}

async function removeStoryLike(storyId, userId) {
    const collection = await dbService.getCollection('story')

    const criteria = {
        _id: ObjectId.createFromHexString(storyId)
    }

    await collection.updateOne(criteria, {
        $pull: { likedBy: { _id: userId } }
    })

    return collection.findOne(criteria)
}

async function _buildCriteria(filterBy) {
    const criteria = {
        txt: { $regex: filterBy.txt, $options: 'i' },
    }

    const { authorId, taggedId, savedBy, viewerId } = filterBy
    logger.info('story.filters.check', { authorId, taggedId, savedBy, viewerId })
    if (authorId) criteria['by._id'] = objectId(authorId, 'author ID').toString()
    if (taggedId) criteria['taggedUsers._id'] = objectId(taggedId, 'tagged account ID').toString()
    if (savedBy) {
        logger.info('story.saved.check', { viewerId, savedBy })
        if (!viewerId) fail(401, 'Sign in to view saved posts')
        if (savedBy !== viewerId) fail(403, 'Saved posts are private to their owner')
        const users = await dbService.getCollection('user')
        const account = await users.findOne({ _id: objectId(viewerId, 'account ID') }, { projection: { savedStoryIds: 1 } })
        if (!account) fail(401, 'Account no longer exists')
        criteria._id = { $in: (account.savedStoryIds || []).map(id => new ObjectId(id)) }
        logger.info('story.saved.allowed', { viewerId, count: criteria._id.$in.length })
    }
    logger.info('story.filters.applied', { keys: Object.keys(criteria) })
    return criteria
}

function _buildSort(filterBy) {
    if (filterBy.authorId) return { isPinned: -1, _id: -1 }
    if (!filterBy.sortField) return { _id: -1 }
    return { [filterBy.sortField]: filterBy.sortDir }
}