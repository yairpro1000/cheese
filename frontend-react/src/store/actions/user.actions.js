import { userService } from '../../services/user'
import { socketService } from '../../services/socket.service'
import { store } from '../store'

import { SET_USER } from '../reducers/user.reducer'

function startSession(user) {
    store.dispatch({ type: SET_USER, user })
    socketService.login(user._id)
    return user
}

export async function login(credentials) {
    return startSession(await userService.login(credentials))
}

export async function signup(credentials) {
    return startSession(await userService.signup(credentials))
}

export async function logout() {
    try {
        await userService.logout()
        store.dispatch({
            type: SET_USER,
            user: null
        })
        socketService.logout()
    } catch (err) {
        console.log('Cannot logout', err)
        throw err
    }
}

// Merge only the returned session fields. A save and a follow may finish out of order.
export function patchSession(fields) {
    const current = store.getState().userModule.user
    if (!current || current._id !== fields._id) return
    const user = userService.saveLoggedinUser({ ...current, ...fields })
    store.dispatch({ type: SET_USER, user })
}
