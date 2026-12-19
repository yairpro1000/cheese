import { dbService } from '../../services/db.service.js'
import { logger } from '../../services/logger.service.js'
import { fail, objectId } from '../../middlewares/resource.middleware.js'

const publicFields = {
    username: 1, fullname: 1, imgUrl: 1, bio: 1, category: 1, website: 1,
    isVerified: 1, following: 1, followers: 1
}

function mini({ _id, username, fullname, imgUrl }) {
    return { _id: String(_id), username, fullname, imgUrl }
}

export async function profile(id, viewerId) {
    const _id = objectId(id, 'profile ID')
    const users = await dbService.getCollection('user')
    logger.info('profile.read.check', { id, viewerId })
    const owner = viewerId === id
    const projection = owner ? { ...publicFields, savedStoryIds: 1 } : publicFields
    const user = await users.findOne({ _id }, { projection })
    if (!user) fail(404, 'Profile not found')
    const stories = await dbService.getCollection('story')
    const postCount = await stories.countDocuments({ 'by._id': id })
    logger.info('profile.read.done', { id, owner, postCount })
    return { ...user, postCount }
}

export async function editProfile(id, actorId, data) {
    logger.info('profile.edit.check', { id, actorId })
    if (actorId !== id) fail(403, 'Only the account owner can edit this profile')
    const _id = objectId(id, 'profile ID')
    logger.info('profile.edit.allowed', { id })
    const fields = {}
    for (const [name, limit] of Object.entries({ fullname: 80, bio: 150, category: 50, website: 300, imgUrl: 1000 })) {
        if (data?.[name] === undefined) continue
        if (typeof data[name] !== 'string' || data[name].length > limit) fail(422, 'Invalid profile field: ' + name)
        fields[name] = data[name].trim()
    }
    if (!Object.keys(fields).length || fields.fullname === '') fail(422, 'Provide valid profile details')
    for (const field of ['website', 'imgUrl']) {
        if (fields[field] && (!URL.canParse(fields[field]) || !['http:', 'https:'].includes(new URL(fields[field]).protocol))) {
            fail(422, 'Invalid link for ' + field)
        }
    }
    logger.info('profile.edit.valid', { id, fields: Object.keys(fields) })
    const users = await dbService.getCollection('user')
    const user = await users.findOneAndUpdate({ _id }, { $set: fields }, {
        returnDocument: 'after', projection: { ...publicFields, isAdmin: 1, score: 1, savedStoryIds: 1 }
    })
    if (!user) fail(404, 'Profile not found')
    const refreshAuthor = 'fullname' in fields || 'imgUrl' in fields
    logger.info('profile.edit.propagate', { id, refreshAuthor })
    if (refreshAuthor) {
        const author = mini(user)
        for (const name of ['story', 'comment']) {
            const collection = await dbService.getCollection(name)
            await collection.updateMany({ 'by._id': id }, { $set: { by: author } })
        }
        for (const field of ['followers', 'following']) {
            await users.updateMany({ [field + '._id']: id }, { $set: { [field + '.$']: author } })
        }
    }
    logger.info('profile.edit.done', { id, refreshAuthor })
    return user
}

export async function setFollowing(actorId, targetId, follow) {
    logger.info('profile.follow.check', { actorId, targetId, follow })
    const actorKey = objectId(actorId, 'account ID')
    const targetKey = objectId(targetId, 'profile ID')
    if (actorKey.equals(targetKey)) fail(422, 'You cannot follow yourself')
    const users = await dbService.getCollection('user')
    const projection = { username: 1, fullname: 1, imgUrl: 1 }
    const actor = await users.findOne({ _id: actorKey }, { projection })
    if (!actor) fail(401, 'Account no longer exists')
    const target = await users.findOne({ _id: targetKey }, { projection })
    if (!target) fail(404, 'Profile not found')
    logger.info('profile.follow.allowed', { actorId, targetId, follow })
    // Both directions are idempotent, including retries after a partial failure.
    for (const [key, field, person] of [[actorKey, 'following', mini(target)], [targetKey, 'followers', mini(actor)]]) {
        const criteria = { _id: key }
        if (follow) criteria[field + '._id'] = { $ne: person._id }
        const update = follow ? { $push: { [field]: person } } : { $pull: { [field]: { _id: person._id } } }
        logger.info('profile.follow.write', { field, follow })
        const result = await users.updateOne(criteria, update)
        logger.info('profile.follow.done', { field, follow, changed: !!result.modifiedCount })
    }
    return users.findOne({ _id: actorKey }, { projection: { following: 1 } })
}

export async function setSaved(actorId, storyId, save) {
    logger.info('profile.save.check', { actorId, storyId, save })
    const _id = objectId(actorId, 'account ID')
    const key = objectId(storyId, 'post ID')
    const stories = await dbService.getCollection('story')
    if (save && !await stories.findOne({ _id: key }, { projection: { _id: 1 } })) fail(404, 'Post not found')
    logger.info('profile.save.allowed', { actorId, save })
    const users = await dbService.getCollection('user')
    const update = save ? { $addToSet: { savedStoryIds: key.toString() } } : { $pull: { savedStoryIds: key.toString() } }
    const result = await users.findOneAndUpdate({ _id }, update, {
        returnDocument: 'after', projection: { savedStoryIds: 1 }
    })
    if (!result) fail(401, 'Account no longer exists')
    logger.info('profile.save.done', { actorId, storyId, save })
    return result
}
