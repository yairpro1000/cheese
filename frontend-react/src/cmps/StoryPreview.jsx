import { Link } from 'react-router-dom'

export function StoryPreview({ story }) {
    return <article className="story-preview">
        <header>
            <Link to={`/story/${story._id}`}>{story.txt}</Link>
        </header>

        <img src={story.imgUrl} alt={story.by.fullname} />
        {story.by && <p>By: <span>{story.by.fullname}</span></p>}
        
    </article>
}