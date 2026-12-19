import { Link } from 'react-router-dom'
import { useState } from 'react'

export function StoryPreview({ story }) {
    const [index, setIndex] = useState(0)
    const media = story.media?.length ? story.media : [{ type: 'image', url: story.imgUrl }]
    const item = media[index] || media[0]
    return <article className="story-preview">
        <header><strong>{story.by?.username || story.by?.fullname}</strong></header>
        {item.type === 'video'
            ? <video controls playsInline preload="metadata" poster={item.posterUrl} src={item.url} />
            : <img src={item.url} alt={story.txt || 'Post'} />}
        {media.length > 1 && <nav aria-label="Post media">
            <button disabled={!index} onClick={() => setIndex(index - 1)}>Previous</button>
            {index + 1} / {media.length}
            <button disabled={index === media.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
        </nav>}
        <Link to={`/story/${story._id}`}>{story.txt || 'View post'}</Link>
    </article>
}
