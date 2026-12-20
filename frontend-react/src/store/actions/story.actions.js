import { storyService } from '../../services/story'
import { store } from '../store'
import { ADD_STORY, REMOVE_STORY, LOAD_STORIES, SET_STORIES, STORIES_FAILED, SET_STORY, UPDATE_STORY, ADD_STORY_MSG } from '../reducers/story.reducer'

let requestId = 0

export async function loadMoreStories(reset = false) {
    const { loading, nextCursor, hasMore } = store.getState().storyModule
    if (!reset && (loading || !hasMore)) return

    const id = ++requestId
    store.dispatch({ type: LOAD_STORIES, reset })
    try {
        const page = await storyService.query({ limit: 5, cursor: reset ? null : nextCursor })
        if (id === requestId) store.dispatch({ type: SET_STORIES, page })
    } catch {
        if (id === requestId) store.dispatch({ type: STORIES_FAILED })
    }
}

export async function loadStory(storyId) {
    try {
        const story = await storyService.getById(storyId)
        store.dispatch(getCmdSetStory(story))
    } catch (err) {
        console.log('Cannot load story', err)
        throw err
    }
}


export async function removeStory(storyId) {
    try {
        const result = await storyService.remove(storyId)
        store.dispatch(getCmdRemoveStory(storyId))
        return result
    } catch (err) {
        console.log('Cannot remove story', err)
        throw err
    }
}

export async function addStory(story) {
    try {
        const savedStory = await storyService.save(story)
        store.dispatch(getCmdAddStory(savedStory))
        return savedStory
    } catch (err) {
        console.log('Cannot add story', err)
        throw err
    }
}

export async function updateStory(story) {
    try {
        const savedStory = await storyService.save(story)
        store.dispatch(getCmdUpdateStory(savedStory))
        return savedStory
    } catch (err) {
        console.log('Cannot save story', err)
        throw err
    }
}

export async function addStoryMsg(storyId, txt) {
    try {
        const msg = await storyService.addStoryMsg(storyId, txt)
        store.dispatch(getCmdAddStoryMsg(msg))
        return msg
    } catch (err) {
        console.log('Cannot add story msg', err)
        throw err
    }
}

export async function addStoryLike(storyId) {
    try {
        const story = await storyService.addStoryLike(storyId)
        store.dispatch(getCmdUpdateStory(story))
        // return story
    }
    catch (err) {
        console.log('Cannot like story', err)
        throw err
    }    
}

export async function removeStoryLike(storyId) {
    try {
        const story = await storyService.removeStoryLike(storyId)
        store.dispatch(getCmdUpdateStory(story))
        // return story
    } catch (err) {
        console.log('Cannot unlike story', err)
        throw err
    }
}

// Command Creators:
function getCmdSetStory(story) {
    return {
        type: SET_STORY,
        story
    }
}
function getCmdRemoveStory(storyId) {
    return {
        type: REMOVE_STORY,
        storyId
    }
}
function getCmdAddStory(story) {
    return {
        type: ADD_STORY,
        story
    }
}
function getCmdUpdateStory(story) {
    return {
        type: UPDATE_STORY,
        story
    }
}
function getCmdAddStoryMsg(msg) {
    return {
        type: ADD_STORY_MSG,
        msg
    }
}

// unitTestActions()
async function unitTestActions() {
    await loadMoreStories(true)
    await addStory(storieservice.getEmptyStory())
    await updateStory({
        _id: 'm1oC7',
        vendor: 'Story-Good',
    })
    await removeStory('m1oC7')
    // TODO unit test addStoryMsg
}
