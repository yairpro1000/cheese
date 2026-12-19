import { Heart, MessageCircle, Send, Bookmark, Repeat2 } from 'lucide-react'

export function StoryActions({
    story,
    isLiked,
    onToggleLike,
    onOpenDetails
}) {
    const likesCount = story.likedBy?.length || 0
    const commentsCount = story.comments?.length || 0

    return (
        <section className="story-actions">

            <button
                className={`like-btn ${isLiked ? 'liked' : ''}`}
                onClick={onToggleLike}
                aria-label={isLiked ? 'Unlike' : 'Like'}
            >
                <Heart />
                {likesCount > 0 && <span>{likesCount}</span>}
            </button>

            <button
                onClick={onOpenDetails}
                aria-label="Comments"
            >
                <MessageCircle />
                {commentsCount > 0 && <span>{commentsCount}</span>}
            </button>

            <button aria-label="Repost">
                <Repeat2 />
            </button>

            <button aria-label="Share">
                <Send />
            </button>

            <button className="bookmark-btn" aria-label="Save">
                <Bookmark />
            </button>

        </section>
    )
}