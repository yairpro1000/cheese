import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'
import { StoryActions } from './StoryActions'
import { StoryComments } from './StoryComments'
import { StoryCarousel } from './StoryCarousel'
import { StoryDetailsModal } from './StoryDetailsModal'
import { addStoryLike, removeStoryLike } from '../store/actions/story.actions'
import { showErrorMsg } from '../services/event-bus.service'

export function StoryPreview({ story }) {
    const { by, txt } = story
    const user = useSelector(state => state.userModule.user)
    const [isSavingLike, setIsSavingLike] = useState(false)
    const [isDetailsOpen, setIsDetailsOpen] = useState(false)

    const likedBy = story.likedBy || []
    const firstLiker = likedBy[0]
    const isLiked = !!user && story.likedBy?.some(
        userWhoLiked => userWhoLiked._id === user._id
    )

    async function onToggleLike(ev, isDoubleClick = false) {
        if (!user) return showErrorMsg('Please log in to like a post')
        if (isSavingLike) return

        try {
            setIsSavingLike(true)

            if (isLiked && !isDoubleClick) await removeStoryLike(story._id)
            else await addStoryLike(story._id)
        }
        catch (err) {
            showErrorMsg('Cannot update like')
        }
        finally {
            setIsSavingLike(false)
        }
    }

    function onOpenDetails() {
        setIsDetailsOpen(true)
    }

    function onCloseDetails() {
        setIsDetailsOpen(false)
    }

    return (
        <>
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

                <StoryCarousel story={story} onLike={onToggleLike} />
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

            {isDetailsOpen && (
                <StoryDetailsModal
                    story={story}
                    isLiked={isLiked}
                    onToggleLike={onToggleLike}
                    onClose={onCloseDetails}
                />
            )}
        </>
    )
}