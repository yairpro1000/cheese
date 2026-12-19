import { ObjectId, ReturnDocument } from 'mongodb'
import { dbService } from '../../services/db.service.js'
import { logger } from '../../services/logger.service.js'

export const commentService = {
    query,
    add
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
        const story = await storyCollection.findOne(
            { _id: storyId },
            { projection: { _id: 1 } }
        )

        if (!story) return null

        const collection = await dbService.getCollection('comment')

        const commentToAdd = {
            storyId,
            parentCommentId: null,
            txt: comment.txt,
            by: comment.by,
            likedBy: [],
            createdAt: Date.now()
        }

        const { insertedId } = await collection.insertOne(commentToAdd)

        // Increase counter in story collection

        const updatedStory = await storyCollection.findOneAndUpdate(
            { _id: storyId },
            { $inc: { commentsCount: 1 } },
            {
                returnDocument: 'after',
                projection: { commentsCount: 1 },
                includeRestultMetadata: false
            }
        )

        return {
            comment: { ...commentToAdd, _id: insertedId },
            commentsCount: updatedStory.commentsCount
        }
    } catch (err) {
        logger.error('Cannot add comment', err)
        throw err
    }
}