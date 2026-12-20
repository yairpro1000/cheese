import { commentService } from '../../services/comment'
import { store } from '../store'
import { LOAD_COMMENTS, SET_COMMENTS, COMMENTS_FAILED, ADD_COMMENT, UPDATE_COMMENT } from '../reducers/comment.reducer'

let requestId = 0

export async function loadMoreComments(storyId, reset = false) {
    const current = store.getState().commentModule
    if (!reset && (current.storyId !== storyId || current.loading || !current.hasMore)) return

    const id = ++requestId
    store.dispatch({ type: LOAD_COMMENTS, storyId, reset })
    try {
        const page = await commentService.query({ storyId, limit: 10, cursor: reset ? null : current.nextCursor })
        if (id === requestId) store.dispatch({ type: SET_COMMENTS, page })
    } catch {
        if (id === requestId) store.dispatch({ type: COMMENTS_FAILED })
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
