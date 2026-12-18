import { Heart, MessageCircle, Send, Bookmark } from 'lucide-react'

export function StoryActions({ story, isLiked, onToggleLike }) {
    const likesCount = story.likedBy?.length || 0

    return (
        <section className="story-actions">

            <div className="action-buttons">
                <button 
                className={isLiked ? 'like-btn liked' : 'like-btn'}
                onClick={onToggleLike}
                aria-label={isLiked ? 'Unlike' : 'Like'}
                >
                    <Heart />
                </button>

                <button aria-label="Comment">
                    <MessageCircle />
                </button>

                <button aria-label="Share">
                    <Send />
                </button>

                <button className="bookmark-btn" aria-label="Save">
                    <Bookmark />
                </button>
            </div>

            <div className="likes-count">
                {likesCount} {likesCount === 1 ? 'like' : 'likes'}
            </div>

        </section>
    )
}