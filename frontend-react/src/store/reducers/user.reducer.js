import { userService } from '../../services/user'

export const SET_USER = 'SET_USER'

const initialState = { user: userService.getLoggedinUser() }

export function userReducer(state = initialState, action) {
    if (action.type === SET_USER) return { ...state, user: action.user }
    return state
}
