import { httpService } from '../http.service'

export const commentService = {
    query,
    add,
    addCommentLike,
    removeCommentLike
}

function query(filterBy) {
    return httpService.get('comment', filterBy)
}

function add(comment) {
    return httpService.post('comment', comment)
}
function addCommentLike(id) {
    return httpService.put(`comment/${id}/like`)
}

function removeCommentLike(id) {
    return httpService.delete(`comment/${id}/like`)
}
