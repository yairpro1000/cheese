import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'

import { loadStories, addStory, updateStory, removeStory, addStoryMsg } from '../store/actions/story.actions'

import { showSuccessMsg, showErrorMsg } from '../services/event-bus.service'
import { storyService } from '../services/story/'
import { userService } from '../services/user'

import { StoryList } from '../cmps/StoryList'
import { StoryFilter } from '../cmps/StoryFilter'

export function StoryIndex() {

    const [ filterBy, setFilterBy ] = useState(storyService.getDefaultFilter())
    const stories = useSelector(storeState => storeState.storyModule.stories)

    useEffect(() => {
        loadStories(filterBy)
         .catch(() => showErrorMsg('Cannot load stories'))
    }, [filterBy])

    async function onRemoveStory(storyId) {
        try {
            await removeStory(storyId)
            showSuccessMsg('Story removed')            
        } catch (err) {
            showErrorMsg('Cannot remove story')
        }
    }

    async function onAddStory() {
        const story = storyService.getEmptyStory()
        story.txt = prompt('Text?', 'Some text')
        story.imgUrl = prompt('imgUrl?', `https://picsum.photos/800/600?random=${crypto.randomUUID()}`)
        try {
            const savedStory = await addStory(story)
            showSuccessMsg(`Story added (id: ${savedStory._id})`)
        } catch (err) {
            showErrorMsg('Cannot add story')
        }        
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
            {/* <header>
                <h2>Stories</h2>
                {userService.getLoggedinUser() && <button onClick={onAddStory}>Add a Story</button>}
            </header>
            <StoryFilter filterBy={filterBy} setFilterBy={setFilterBy} /> */}
            <StoryList 
                stories={stories}
                onRemoveStory={onRemoveStory} 
                onUpdateStory={onUpdateStory}/>
        </section>
    )
}