import { httpService } from '../http.service'

export const commentService = {
    query,
    add
}

function query(filterBy) {
    return httpService.get('comment', filterBy)
}

function add(comment) {
    return httpService.post('comment', comment)
}