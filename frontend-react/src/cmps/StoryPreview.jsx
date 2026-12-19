import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'
import { StoryActions } from './StoryActions'
import { StoryCarousel } from './StoryCarousel'
import { useStoryLike } from '../hooks/useStoryLike'

export function StoryPreview({ story, paused }) {
    const { by, txt, likedBy = [] } = story
    const firstLiker = likedBy[0]
    const { isLiked, onToggleLike } = useStoryLike(story)
    const location = useLocation()
    const navigate = useNavigate()

    function onOpenDetails() {
        navigate(`/story/${story._id}`, { state: { backgroundLocation: location } })
    }

    return (
        <article className="story-preview">

            <header className="story-header">
                <Link to={`/user/${by._id}`} className="story-author">
                    <img src={by.imgUrl} alt={by.fullname} />
                    <span>{by.username || by.fullname}</span>
                </Link>

                <button className="more-btn" aria-label="More options">
                    <Ellipsis />
                </button>
            </header>

            <StoryCarousel story={story} onLike={onToggleLike} paused={paused} />
            <div className="story-content">
                <StoryActions
                    story={story}
                    isLiked={isLiked}
                    onToggleLike={onToggleLike}
                    onOpenDetails={onOpenDetails}
                />

                {firstLiker && (
                    <div className="liked-by">
                        Liked by{' '}
                        <Link to={`/user/${firstLiker._id}`}>
                            {firstLiker.username || firstLiker.fullname}
                        </Link>
                        {likedBy.length > 1 && (
                            <> and <strong>others</strong></>
                        )}
                    </div>
                )}

                <section className="story-caption">
                    <Link to={`/user/${by._id}`}>
                        {by.username || by.fullname}
                    </Link>
                    <span>{txt}</span>
                </section>
            </div>
        </article>
    )
}
