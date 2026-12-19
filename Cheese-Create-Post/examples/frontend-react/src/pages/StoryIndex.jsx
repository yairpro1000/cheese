import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'

import { loadStories, updateStory, removeStory } from '../store/actions/story.actions'

import { showSuccessMsg, showErrorMsg } from '../services/event-bus.service'
import { storyService } from '../services/story/'
import { CreatePostModal } from '../cmps/CreatePostModal'

import { StoryList } from '../cmps/StoryList'
import { StoryFilter } from '../cmps/StoryFilter'

export function StoryIndex() {

    const [ filterBy, setFilterBy ] = useState(storyService.getDefaultFilter())
    const stories = useSelector(storeState => storeState.storyModule.stories)

    useEffect(() => {
        loadStories(filterBy)
    }, [filterBy])

    async function onRemoveStory(storyId) {
        try {
            await removeStory(storyId)
            showSuccessMsg('Story removed')            
        } catch (err) {
            showErrorMsg('Cannot remove story')
        }
    }

    const [creating, setCreating] = useState(false)
    const user = useSelector(state => state.userModule.user)

    function onShared() {
        setCreating(false)
        showSuccessMsg('Post shared')
    }

    async function onUpdateStory(story) {
        const speed = +prompt('New speed?', story.speed) || 0
        if(speed === 0 || speed === story.speed) return

        const storyToSave = { ...story, speed }
        try {
            const savedStory = await updateStory(storyToSave)
            showSuccessMsg(`Story updated, new speed: ${savedStory.speed}`)
        } catch (err) {
            showErrorMsg('Cannot update story')
        }        
    }

    return (
        <section className="story-index">
            <header>
                <h2>Stories</h2>
                {user && <button onClick={() => setCreating(true)}>＋ Create</button>}
                {creating && user && <CreatePostModal user={user}
                    onClose={() => setCreating(false)} onShared={onShared} />}
            </header>
            <StoryFilter filterBy={filterBy} setFilterBy={setFilterBy} />
            <StoryList 
                stories={stories}
                onRemoveStory={onRemoveStory} 
                onUpdateStory={onUpdateStory}/>
        </section>
    )
}