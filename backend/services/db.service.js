import { MongoClient } from 'mongodb'

import { config } from '../config/index.js'
import { logger } from './logger.service.js'

export const dbService = { getCollection }

let connection

async function getCollection(collectionName) {
    connection ??= connect()
    const db = await connection
    return db.collection(collectionName)
}

async function connect() {
    const { target, dbName } = config
    logger.info('database.connect.start', { target, dbName })
    try {
        const client = await MongoClient.connect(config.dbURL)
        logger.info('database.connect.ready', { target, dbName })
        return client.db(dbName)
    } catch (err) {
        connection = null
        const reason = err.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[hidden]')
        logger.error('database.connect.failed', { target, dbName, code: err.code, reason })
        throw new Error(reason)
    }
}
