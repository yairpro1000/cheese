import { StoryPreview } from './StoryPreview'

export function StoryList({ stories, paused }) {
    return (
        <section>
            <ul className="story-list">
                {stories.map(story => (
                    <li key={story._id}>
                        <StoryPreview story={story} paused={paused} />
                    </li>
                ))}
            </ul>
        </section>
    )
}
