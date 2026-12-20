import database from './database.cjs'

export default function production(env) {
    return {
        dbURL: database.resolveUri(env),
        dbName: env.DB_NAME || 'cheese'
    }
}
