import database from './database.cjs'

export default function development(env) {
    return {
        dbURL: database.resolveUri(env, 'mongodb://127.0.0.1:27017'),
        dbName: env.MONGO_DB || 'cheese_tester_db'
    }
}
