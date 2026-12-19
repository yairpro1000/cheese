import { commentService } from '../../services/comment'
import { store } from '../store'
import { LOAD_COMMENTS, SET_COMMENTS, ADD_COMMENT, UPDATE_COMMENT } from '../reducers/comment.reducer'

let requestId = 0

export async function loadComments(filterBy) {
    const id = ++requestId
    store.dispatch({ type: LOAD_COMMENTS, storyId: filterBy.storyId })
    try {
        const comments = await commentService.query(filterBy)
        if (id === requestId) store.dispatch({ type: SET_COMMENTS, comments })
    } catch {
        if (id === requestId) store.dispatch({ type: SET_COMMENTS, comments: [], error: true })
    }
}

export async function addComment(comment) {
    const { comment: savedComment, commentsCount } = await commentService.add(comment)
    store.dispatch({ type: ADD_COMMENT, comment: savedComment, commentsCount })
    return savedComment
}

export async function addCommentLike(commentId) {
    const comment = await commentService.addCommentLike(commentId)
    store.dispatch({ type: UPDATE_COMMENT, comment })
}

export async function removeCommentLike(commentId) {
    const comment = await commentService.removeCommentLike(commentId)
    store.dispatch({ type: UPDATE_COMMENT, comment })
}
