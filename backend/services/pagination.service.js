import { ObjectId } from 'mongodb'
import { logger } from './logger.service.js'

export function readPage(scope, query) {
    const { limit, cursor } = query
    const context = { scope, hasCursor: cursor !== undefined, limit: String(limit).slice(0, 12), maxLimit: 50 }
    logger.info('page.check', context)
    if (limit === undefined && cursor === undefined) {
        logger.info('page.legacy', { scope })
        return null
    }
    function reject(reason) {
        logger.warn('page.rejected', { ...context, reason })
        throw Object.assign(new Error(reason), { status: 400 })
    }
    if (typeof limit !== 'string' || !/^[1-9]\d?$/.test(limit) || Number(limit) > 50) {
        reject('Page limit must be an integer from 1 to 50')
    }
    if (scope === 'story' && ['authorId', 'taggedId', 'savedBy', 'pageIdx', 'sortField', 'sortDir']
        .some(key => query[key] !== undefined)) {
        reject('Feed pagination requires default ordering and no profile filters or page index')
    }

    const page = { limit: Number(limit) }
    if (cursor !== undefined) {
        if (typeof cursor !== 'string') reject('Invalid cursor')
        if (scope === 'story') {
            if (!ObjectId.isValid(cursor)) reject('Invalid story cursor')
            page.before = new ObjectId(cursor)
        } else {
            const match = /^(\d{1,16})_([a-f\d]{24})$/i.exec(cursor)
            if (!match || !Number.isSafeInteger(Number(match[1]))) reject('Invalid comment cursor')
            page.createdAt = Number(match[1])
            page.before = new ObjectId(match[2])
        }
    }
    logger.info('page.accepted', { ...context, branch: page.before ? 'next' : 'first' })
    return page
}
