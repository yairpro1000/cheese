import production from './prod.js'
import development from './dev.js'
import { logger } from '../services/logger.service.js'

function loadConfig(env) {
    const isProduction = env.NODE_ENV === 'production'
    const context = {
        mode: isProduction ? 'production' : 'development',
        hasMongoUri: !!env.MONGODB_URI,
        hasMongoUrl: !!env.MONGO_URL
    }
    logger.info('database.config.check', context)
    try {
        const settings = isProduction ? production(env) : development(env)
        const host = new URL(settings.dbURL).hostname
        const target = host.endsWith('.mongodb.net') ? 'atlas'
            : ['localhost', '127.0.0.1', '[::1]'].includes(host) ? 'local' : 'remote'
        logger.info('database.config.selected', { ...context, target, dbName: settings.dbName })
        return { ...settings, target }
    } catch (err) {
        const reason = err.code === 'ERR_INVALID_URL' ? 'Invalid MongoDB URI' : err.message
        logger.error('database.config.failed', { ...context, reason })
        throw new Error(reason)
    }
}

export const config = loadConfig(process.env)
