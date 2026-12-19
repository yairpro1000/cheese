import { useEffect } from 'react'
import { useSelector } from 'react-redux'

import { loadStories } from '../store/actions/story.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { storyService } from '../services/story'
import { StoryList } from '../cmps/StoryList'

export function StoryIndex({ paused }) {
    const stories = useSelector(state => state.storyModule.stories)

    useEffect(() => {
        loadStories(storyService.getDefaultFilter())
            .catch(() => showErrorMsg('Cannot load stories'))
    }, [])

    return (
        <section className="story-index">
            <StoryList stories={stories} paused={paused} />
        </section>
    )
}
