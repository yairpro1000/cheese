import { initialPage, mergePage } from '../pagination'
import { ADD_COMMENT } from './comment.reducer'

export const LOAD_STORIES = 'LOAD_STORIES'
export const STORIES_FAILED = 'STORIES_FAILED'
export const SET_STORIES = 'SET_STORIES'
export const SET_STORY = 'SET_STORY'
export const REMOVE_STORY = 'REMOVE_STORY'
export const ADD_STORY = 'ADD_STORY'
export const UPDATE_STORY = 'UPDATE_STORY'
export const ADD_STORY_MSG = 'ADD_STORY_MSG'

const initialState = {
    ...initialPage,
    stories: [],
    story: null
}

export function storyReducer(state = initialState, action) {
    var newState = state
    var stories
    switch (action.type) {
        case LOAD_STORIES:
            return action.reset
                ? { ...state, ...initialPage, stories: [], loading: true }
                : { ...state, loading: true, error: false }
        case SET_STORIES: {
            const { items, ...page } = mergePage(state.stories, action.page)
            return { ...state, ...page, stories: items }
        }
        case STORIES_FAILED:
            return { ...state, loading: false, error: true }
        case SET_STORY:
            newState = { ...state, story: action.story }
            break
        case REMOVE_STORY:
            const lastRemovedStory = state.stories.find(story => story._id === action.storyId)
                || (state.story?._id === action.storyId ? state.story : null)
            stories = state.stories.filter(story => story._id !== action.storyId)
            newState = { ...state, stories, lastRemovedStory,
                story: state.story?._id === action.storyId ? null : state.story }
            break
        case ADD_STORY:
            newState = { ...state, stories: [action.story, ...state.stories.filter(s => s._id !== action.story._id)] }
            break
        case UPDATE_STORY:
            stories = state.stories.map(story => (story._id === action.story._id) ? action.story : story)
            newState = {
                ...state,
                stories,
                story: state.story?._id === action.story._id ? action.story : state.story
            }
            break
        case ADD_COMMENT:
            const { comment, commentsCount } = action

            newState = {
                ...state,
                stories: state.stories.map(story =>
                    story._id === comment.storyId
                        ? { ...story, commentsCount }
                        : story
                ),
                story: state.story?._id === comment.storyId
                    ? { ...state.story, commentsCount }
                    : state.story
            }
            break
        case ADD_STORY_MSG:
            if (action.msg && state.story) {
                newState = { ...state, story: { ...state.story, msgs: [...state.story.msgs || [], action.msg] } }
                break
            }
        default:
    }
    return newState
}

// unitTestReducer()

function unitTestReducer() {
    var state = initialState
    const story1 = { _id: 'b101', vendor: 'Story ' + parseInt('' + Math.random() * 10), speed: 12, owner: null, msgs: [] }
    const story2 = { _id: 'b102', vendor: 'Story ' + parseInt('' + Math.random() * 10), speed: 13, owner: null, msgs: [] }

    state = storyReducer(state, { type: SET_STORIES, page: { items: [story1], nextCursor: null } })
    console.log('After SET_STORIES:', state)

    state = storyReducer(state, { type: ADD_STORY, story: story2 })
    console.log('After ADD_STORY:', state)

    state = storyReducer(state, { type: UPDATE_STORY, story: { ...story2, vendor: 'Good' } })
    console.log('After UPDATE_STORY:', state)

    state = storyReducer(state, { type: REMOVE_STORY, storyId: story2._id })
    console.log('After REMOVE_STORY:', state)

    state = storyReducer(state, { type: SET_STORY, story: story1 })
    console.log('After SET_STORY:', state)

    const msg = { id: 'm' + parseInt('' + Math.random() * 100), txt: 'Some msg', by: { _id: 'u123', fullname: 'test' } }
    state = storyReducer(state, { type: ADD_STORY_MSG, storyId: story1._id, msg })
    console.log('After ADD_STORY_MSG:', state)
}

