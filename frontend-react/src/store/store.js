import { legacy_createStore as createStore, combineReducers } from 'redux'

import { userReducer } from './reducers/user.reducer'
import { storyReducer } from './reducers/story.reducer'
import { commentReducer } from './reducers/comment.reducer'

const rootReducer = combineReducers({
    userModule: userReducer,
    storyModule: storyReducer,
    commentModule: commentReducer
})


const middleware = (window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__)? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__() : undefined
export const store = createStore(rootReducer, middleware)
