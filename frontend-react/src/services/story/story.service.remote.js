import { httpService } from '../http.service'

export const storyService = {
    query,
    getById,
    save,
    remove,
    addStoryMsg,
    addStoryLike,
    removeStoryLike
}

async function query(filterBy = { txt: '', minSpeed: 0 }) {
    return httpService.get(`story`, filterBy)
}

function getById(storyId) {
    return httpService.get(`story/${storyId}`)
}

async function remove(storyId) {
    return httpService.delete(`story/${storyId}`)
}
async function save(story) {
    var savedStory
    if (story._id) {
        savedStory = await httpService.put(`story/${story._id}`, story)
    } else {
        savedStory = await httpService.post('story', story)
    }
    return savedStory
}

async function addStoryMsg(storyId, txt) {
    const savedMsg = await httpService.post(`story/${storyId}/msg`, {txt})
    return savedMsg
}

function addStoryLike(storyId) {
    return httpService.put(`story/${storyId}/like`)
}

function removeStoryLike(storyId) {
    return httpService.delete(`story/${storyId}/like`)
}