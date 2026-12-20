function resolveUri({ MONGODB_URI, MONGO_URL }, fallback) {
    if (MONGODB_URI && MONGO_URL && MONGODB_URI !== MONGO_URL) {
        throw new Error('Conflicting MONGODB_URI and MONGO_URL. Set only one connection URI.')
    }
    const uri = MONGODB_URI || MONGO_URL || fallback
    if (!uri) throw new Error('Missing MONGO_URL or MONGODB_URI.')
    return uri
}

module.exports = { resolveUri }
