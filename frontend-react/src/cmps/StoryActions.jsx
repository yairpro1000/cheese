import { useState } from 'react'
import { useSelector } from 'react-redux'
import { patchSession } from '../store/actions/user.actions'
import { userService } from '../services/user'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { Heart, MessageCircle, Send, Bookmark, Repeat2 } from 'lucide-react'

export function StoryActions({
    story,
    isLiked,
    onToggleLike,
    onOpenDetails
}) {
    const user = useSelector(state => state.userModule.user)
    const [saving, setSaving] = useState(false)
    const saved = !!user?.savedStoryIds?.includes(story._id)

    async function toggleSaved() {
        if (!user) return showErrorMsg('Log in to save posts')
        setSaving(true)
        try {
            patchSession(await userService.setSaved(story._id, !saved))
        } catch (err) {
            showErrorMsg(err.response?.data?.error || 'Could not save post')
        } finally {
            setSaving(false)
        }
    }

    async function share() {
        const url = new URL('/story/' + story._id, window.location.origin).href
        try {
            if (navigator.share) return await navigator.share({ url })
            await navigator.clipboard.writeText(url)
            showSuccessMsg('Link copied')
        } catch (err) {
            if (err.name !== 'AbortError') window.prompt('Copy post link', url)
        }
    }

    const likesCount = story.likedBy?.length || 0
    const commentsCount = story.commentsCount ?? 0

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

            <button aria-label="Share" onClick={share}>
                <Send />
            </button>

            <button className="bookmark-btn" aria-label={saved ? 'Unsave' : 'Save'} aria-pressed={saved}
                disabled={saving} onClick={toggleSaved}>
                <Bookmark fill={saved ? 'currentColor' : 'none'} />
            </button>

        </section>
    )
}