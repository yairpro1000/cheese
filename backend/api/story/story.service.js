import { ObjectId } from 'mongodb'

import { logger } from '../../services/logger.service.js'
import { makeId } from '../../services/util.service.js'
import { dbService } from '../../services/db.service.js'
import { asyncLocalStorage } from '../../services/als.service.js'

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
        const criteria = _buildCriteria(filterBy)
        const sort = _buildSort(filterBy)

        const collection = await dbService.getCollection('story')
        var storyCursor = await collection.find(criteria, { sort })
        // var storyCursor = await collection.find({})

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
    try {
        const criteria = { _id: ObjectId.createFromHexString(storyId) }

        const collection = await dbService.getCollection('story')
        const story = await collection.findOne(criteria)

        story.createdAt = story._id.getTimestamp()
        return story
    } catch (err) {
        logger.error(`while finding story ${storyId}`, err)
        throw err
    }
}

async function remove(storyId) {
    const { loggedinUser } = asyncLocalStorage.getStore()
    const { _id: ownerId, isAdmin } = loggedinUser

    try {
        const criteria = {
            _id: ObjectId.createFromHexString(storyId),
        }
        if (!isAdmin) criteria['owner._id'] = ownerId

        const collection = await dbService.getCollection('story')
        const res = await collection.deleteOne(criteria)

        if (res.deletedCount === 0) throw ('Not your story')
        return storyId
    } catch (err) {
        logger.error(`cannot remove story ${storyId}`, err)
        throw err
    }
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

async function update(story) {
    const storyToSave = { vendor: story.vendor, speed: story.speed }

    try {
        const criteria = { _id: ObjectId.createFromHexString(story._id) }

        const collection = await dbService.getCollection('story')
        await collection.updateOne(criteria, { $set: storyToSave })

        return story
    } catch (err) {
        logger.error(`cannot update story ${story._id}`, err)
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

function _buildCriteria(filterBy) {
    const criteria = {
        txt: { $regex: filterBy.txt, $options: 'i' },
    }

    return criteria
}

function _buildSort(filterBy) {
    if (!filterBy.sortField) return {}
    return { [filterBy.sortField]: filterBy.sortDir }
}