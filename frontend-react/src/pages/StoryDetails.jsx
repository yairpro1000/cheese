import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { loadStory } from '../store/actions/story.actions'
import { useStoryLike } from '../hooks/useStoryLike'
import { PostOptions } from '../cmps/PostOptions'

import { Modal } from '../cmps/Modal'
import { StoryCarousel } from '../cmps/StoryCarousel'
import { StoryActions } from '../cmps/StoryActions'
import { StoryComments } from '../cmps/StoryComments'

export function StoryDetails() {
    const { storyId } = useParams()
    const location = useLocation()
    const navigate = useNavigate()
    const inputRef = useRef(null)
    const [failedId, setFailedId] = useState(null)
    const story = useSelector(({ storyModule }) =>
        storyModule.stories.find(item => item._id === storyId) ||
        (storyModule.story?._id === storyId ? storyModule.story : null)
    )
    const removed = useSelector(({ storyModule }) => storyModule.lastRemovedStory?._id === storyId)
    const { isLiked, onToggleLike } = useStoryLike(story)

    useEffect(() => {
        if (story || removed) return
        setFailedId(null)
        loadStory(storyId).catch(() => setFailedId(storyId))
    }, [storyId, story, removed])

    const content = story ? renderPost() : (
        <div className="story-status">
            {removed || failedId === storyId ? (
                <p role="alert">Couldn’t load this post. <Link to="/">Back to feed</Link></p>
            ) : <p role="status">Loading post…</p>}
        </div>
    )

    if (location.state?.backgroundLocation) {
        return (
            <Modal title="Post details" className="story-details-view" onClose={() => navigate(-1)}>
                {content}
            </Modal>
        )
    }

    return <section className="story-details-view story-details-page">{content}</section>

    function renderPost() {
        const { by, likedBy = [] } = story
        const posted = new Date(story.createdAt || parseInt(story._id.slice(0, 8), 16) * 1000)

        return (
            <article className="story-details">

                <section className="story-media">
                    <StoryCarousel story={story} onLike={onToggleLike} />
                </section>

                <section className="story-info">

                    <header className="story-header">
                        <Link to={`/user/${by._id}`}>
                            <img src={by.imgUrl} alt="" />
                            <span>{by.username || by.fullname}</span>
                        </Link>

                        <PostOptions story={story} onDeleted={() => {
                            if (location.state?.backgroundLocation) navigate(-1)
                            else navigate('/', { replace: true })
                        }} />
                    </header>

                    <StoryComments key={story._id} story={story} inputRef={inputRef}>
                        <StoryActions
                            story={story}
                            isLiked={isLiked}
                            onToggleLike={onToggleLike}
                            onOpenDetails={() => inputRef.current.focus()}
                        />
                        <div className="story-stats">
                            <strong>{likedBy.length} {likedBy.length === 1 ? 'like' : 'likes'}</strong>
                            <time>{posted.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
                        </div>
                    </StoryComments>

                </section>

            </article>
        )
    }
}
