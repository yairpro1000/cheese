import { initialPage, mergePage } from '../pagination'

export const COMMENTS_FAILED = 'COMMENTS_FAILED'
export const SET_COMMENTS = 'SET_COMMENTS'
export const LOAD_COMMENTS = 'LOAD_COMMENTS'
export const REMOVE_COMMENT = 'REMOVE_COMMENT'
export const ADD_COMMENT = 'ADD_COMMENT'
export const UPDATE_COMMENT = 'UPDATE_COMMENT'

const initialState = {
    comments: [],
    storyId: null,
    ...initialPage,
}

export function commentReducer(state = initialState, action) {
    var newState = state
    var comments

    switch (action.type) {
        case LOAD_COMMENTS:
            return action.reset
                ? { ...initialState, storyId: action.storyId, loading: true }
                : { ...state, loading: true, error: false }
        case SET_COMMENTS: {
            const { items, ...page } = mergePage(state.comments, action.page)
            return { ...state, ...page, comments: items }
        }
        case COMMENTS_FAILED:
            return { ...state, loading: false, error: true }
        case REMOVE_COMMENT:
            const lastRemovedComment = state.comments.find(comment => comment._id === action.commentId)
            comments = state.comments.filter(comment => comment._id !== action.commentId)
            newState = { ...state, comments, lastRemovedComment }
            break
        case ADD_COMMENT:
            if (state.storyId !== action.comment.storyId || state.comments.some(item => item._id === action.comment._id)) return state
            newState = { ...state, comments: [action.comment, ...state.comments] }
            break
        case UPDATE_COMMENT:
            comments = state.comments.map(comment => (comment._id === action.comment._id) ? action.comment : comment)
            newState = { ...state, comments }
            break
        default:
    }
    return newState
}
