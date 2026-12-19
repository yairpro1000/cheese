export const SET_COMMENTS = 'SET_COMMENTS'
export const SET_COMMENT = 'SET_COMMENTS'
export const REMOVE_COMMENT = 'REMOVE_COMMENT'
export const ADD_COMMENT = 'ADD_COMMENT'
export const UPDATE_COMMENT = 'UPDATE_COMMENT'

const initialState = {
    comments: [],
}

export function commentReducer(state = initialState, action) {
    var newState = state
    var comments

    switch (action.type) {
        case SET_COMMENTS:
            newState = { ...state, comments: action.comments }
            break
        case SET_COMMENT:
            newState = { ...state, comment: action.comment }
            break
        case REMOVE_COMMENT:
            const lastRemovedComment = state.comments.find(comment => comment._id === action.commentId)
            comments = state.comments.filter(comment => comment._id !== action.commentId)
            newState = { ...state, comments, lastRemovedComment }
            break
        case ADD_COMMENT:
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

// unitTestReducer()

function unitTestReducer() {
    var state = initialState
    const comment1 = { _id: 'b101', vendor: 'Comment ' + parseInt('' + Math.random() * 10), speed: 12, owner: null, msgs: [] }
    const comment2 = { _id: 'b102', vendor: 'Comment ' + parseInt('' + Math.random() * 10), speed: 13, owner: null, msgs: [] }

    state = commentReducer(state, { type: SET_COMMENTS, comments: [comment1] })
    console.log('After SET_COMMENTS:', state)

    state = commentReducer(state, { type: ADD_COMMENT, comment: comment2 })
    console.log('After ADD_COMMENT:', state)

    state = commentReducer(state, { type: UPDATE_COMMENT, comment: { ...comment2, vendor: 'Good' } })
    console.log('After UPDATE_COMMENT:', state)

    state = commentReducer(state, { type: REMOVE_COMMENT, commentId: comment2._id })
    console.log('After REMOVE_COMMENT:', state)

    state = commentReducer(state, { type: SET_COMMENT, comment: comment1 })
    console.log('After SET_COMMENT:', state)

    const msg = { id: 'm' + parseInt('' + Math.random() * 100), txt: 'Some msg', by: { _id: 'u123', fullname: 'test' } }
    state = commentReducer(state, { type: ADD_COMMENT_MSG, commentId: comment1._id, msg })
    console.log('After ADD_COMMENT_MSG:', state)
}

