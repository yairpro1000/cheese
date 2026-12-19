import { randomBytes } from 'node:crypto'
import Cryptr from 'cryptr'
import bcrypt from 'bcrypt'

import { userService } from '../user/user.service.js'
import { logger } from '../../services/logger.service.js'

const cryptr = new Cryptr(process.env.SECRET || randomBytes(32).toString('hex'))

export const authService = { signup, login, getLoginToken, validateToken }

function deny(event, status, reason, message = reason) {
    logger.warn(event, { status, reason })
    throw Object.assign(new Error(message), { status, publicMessage: message })
}

function credentials(username, password) {
    logger.info('auth.credentials.check', { maxPasswordBytes: 72 })
    if (typeof username !== 'string' || !username.trim()) {
        deny('auth.credentials.denied', 422, 'Enter a username.')
    }
    if (typeof password !== 'string' || !password) {
        deny('auth.credentials.denied', 422, 'Enter a password.')
    }
    if (Buffer.byteLength(password) > 72) {
        deny('auth.credentials.denied', 422, 'Password must be at most 72 bytes.')
    }
    logger.info('auth.credentials.valid')
    return username.trim()
}

function sessionUser({ _id, username, fullname, imgUrl, score, isAdmin, following = [], savedStoryIds = [] }) {
    return { _id: String(_id), username, fullname, imgUrl, score, isAdmin, following, savedStoryIds }
}

async function login(username, password) {
    const name = credentials(username, password)
    const invalid = 'Incorrect username or password.'
    logger.info('auth.login.lookup')
    const user = await userService.getByUsername(name)
    if (!user) deny('auth.login.denied', 401, 'Username not found', invalid)
    logger.info('auth.login.found', { userId: user._id })

    logger.info('auth.password.check', { userId: user._id, algorithm: 'bcrypt' })
    if (typeof user.password !== 'string' || !user.password) {
        deny('auth.login.denied', 401, 'Missing password hash', invalid)
    }
    const match = await bcrypt.compare(password, user.password)
    if (!match) deny('auth.login.denied', 401, 'Password mismatch', invalid)
    logger.info('auth.password.verified', { userId: user._id })
    return sessionUser(user)
}

async function signup({ username, password, fullname, imgUrl } = {}) {
    const name = credentials(username, password)
    logger.info('auth.signup.profile.check')
    if (typeof fullname !== 'string' || !fullname.trim()) {
        deny('auth.signup.denied', 422, 'Enter your full name.')
    }
    if (imgUrl && (typeof imgUrl !== 'string' || !imgUrl.startsWith('https://'))) {
        deny('auth.signup.denied', 422, 'Choose a valid profile photo.')
    }
    logger.info('auth.signup.profile.valid', { hasPhoto: !!imgUrl })
    logger.info('auth.signup.lookup')
    if (await userService.getByUsername(name)) {
        deny('auth.signup.denied', 409, 'Username already taken.')
    }
    logger.info('auth.signup.available')
    const saltRounds = 10
    logger.info('auth.signup.hash', { saltRounds })
    const hash = await bcrypt.hash(password, saltRounds)
    logger.info('auth.signup.hashed')
    const user = await userService.add({
        username: name, password: hash, fullname: fullname.trim(), imgUrl, isAdmin: false
    })
    logger.info('auth.signup.created', { userId: user._id })
    return sessionUser(user)
}

function getLoginToken(user) {
    // Keep the following list out of the cookie.
    const { _id, username, fullname, imgUrl, score, isAdmin } = user
    return cryptr.encrypt(JSON.stringify({ _id, username, fullname, imgUrl, score, isAdmin }))
}

function validateToken(loginToken) {
    try {
        return JSON.parse(cryptr.decrypt(loginToken))
    } catch {
        logger.warn('auth.token.invalid', { reason: 'Could not decrypt or parse login token' })
        return null
    }
}
