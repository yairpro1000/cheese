import { ObjectId } from 'mongodb'
import { dbService } from '../../services/db.service.js'
import { logger } from '../../services/logger.service.js'

export const commentService = {
    query,
    add,
    setLike
}

async function query(filterBy) {
    try {
        const collection = await dbService.getCollection('comment')

        const criteria = {
            storyId: ObjectId.createFromHexString(filterBy.storyId)
        }

        const comments = await collection
            .find(criteria)
            .sort({ createdAt: -1 })
            .toArray()

        return comments
    } catch (err) {
        logger.error('Cannot find comments', err)
        throw err
    }
}

async function add(comment) {
    try {
        const storyId = ObjectId.createFromHexString(comment.storyId)

        const storyCollection = await dbService.getCollection('story')
        logger.info('comment.story.check', { storyId })
        const story = await storyCollection.findOne(
            { _id: storyId },
            { projection: { _id: 1 } }
        )

        if (!story) throw failure(404, 'Story not found')
        logger.info('comment.story.found', { storyId })

        const collection = await dbService.getCollection('comment')

        let parentCommentId = null
        logger.info('comment.parent.check', { storyId, requested: comment.parentCommentId })
        if (comment.parentCommentId) {
            const parent = await collection.findOne({ _id: new ObjectId(comment.parentCommentId) })
            if (!parent) throw failure(404, 'Parent comment not found')
            if (!storyId.equals(parent.storyId)) throw failure(422, 'Parent belongs to another story')
            parentCommentId = parent.parentCommentId || parent._id
        }
        logger.info('comment.parent.resolved', { parentCommentId })

        const commentToAdd = {
            storyId,
            parentCommentId,
            txt: comment.txt,
            by: comment.by,
            likedBy: [],
            createdAt: Date.now()
        }

        const { insertedId } = await collection.insertOne(commentToAdd)

        logger.info('comment.increment', { insertedId, storyId })

        const updatedStory = await storyCollection.findOneAndUpdate(
            { _id: storyId },
            { $inc: { commentsCount: 1 } },
            {
                returnDocument: 'after',
                projection: { commentsCount: 1 },
                includeResultMetadata: false
            }
        )

        return {
            comment: { ...commentToAdd, _id: insertedId },
            commentsCount: updatedStory.commentsCount
        }
    } catch (err) {
        logger.error('comment.create.failed', { storyId: comment.storyId, reason: err.message })
        throw err
    }
}

function failure(status, message) {
    return Object.assign(new Error(message), { status })
}

async function setLike(commentId, user, like) {
    const collection = await dbService.getCollection('comment')
    const _id = new ObjectId(commentId)
    const miniUser = { _id: user._id, fullname: user.fullname, imgUrl: user.imgUrl }
    logger.info('comment.like.check', { commentId, like })
    const criteria = like ? { _id, 'likedBy._id': { $ne: user._id } } : { _id }
    const update = like
        ? { $push: { likedBy: miniUser } }
        : { $pull: { likedBy: { _id: user._id } } }

    const { modifiedCount } = await collection.updateOne(criteria, update)
    const comment = await collection.findOne({ _id })
    if (!comment) throw failure(404, 'Comment not found')
    logger.info('comment.like.result', { commentId, like, changed: !!modifiedCount })
    return comment
}
