import { commentService } from '../../services/comment'
import { store } from '../store'
import { SET_COMMENTS, ADD_COMMENT } from '../reducers/comment.reducer'

export async function loadComments(filterBy) {
    try {
        const comments = await commentService.query(filterBy)
        store.dispatch({ type: SET_COMMENTS, comments })
    } catch (err) {
        console.log('Cannot load comments', err)
        throw err
    }
}

export async function addComment(comment) {
    try {
        const { comment: savedComment, commentsCount } = await commentService.add(comment)
        store.dispatch({ type: ADD_COMMENT, comment: savedComment, commentsCount })
    } catch (err) {
        console.log('Cannot add comment', err)
        throw err
    }
}