import {userService} from './user.service.js'
import {logger} from '../../services/logger.service.js'
import { asyncLocalStorage } from '../../services/als.service.js'
import { profile, editProfile, setFollowing, setSaved } from './profile.service.js'
import { startSession } from '../auth/auth.controller.js'

export async function getUser(req, res) {
    res.json(await profile(req.params.id, asyncLocalStorage.getStore()?.loggedinUser?._id))
}

export async function followUser(req, res) {
    res.json(await setFollowing(req.loggedinUser._id, req.params.id, req.method === 'PUT'))
}

export async function savePost(req, res) {
    res.json(await setSaved(req.loggedinUser._id, req.params.id, req.method === 'PUT'))
}

export async function getUsers(req, res) {
    try {
        const filterBy = {
            txt: req.query?.txt || '',
            minBalance: +req.query?.minBalance || 0
        }
        const users = await userService.query(filterBy)
        res.send(users)
    } catch (err) {
        logger.error('Failed to get users', err)
        res.status(400).send({ err: 'Failed to get users' })
    }
}

export async function deleteUser(req, res) {
    try {
        await userService.remove(req.params.id)
        res.send({ msg: 'Deleted successfully' })
    } catch (err) {
        logger.error('Failed to delete user', err)
        res.status(400).send({ err: 'Failed to delete user' })
    }
}

export async function updateUser(req, res) {
    const user = await editProfile(req.params.id, req.loggedinUser._id, req.body)
    startSession(res, user, 200)
}
