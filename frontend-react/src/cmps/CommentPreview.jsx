import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { addCommentLike, removeCommentLike } from '../store/actions/comment.actions'

function relativeTime(createdAt) {
    const minutes = Math.floor((Date.now() - new Date(createdAt)) / 60000)
    if (minutes < 1) return 'now'
    if (minutes < 60) return minutes + 'm'
    if (minutes < 1440) return Math.floor(minutes / 60) + 'h'
    return Math.floor(minutes / 1440) + 'd'
}

export function CommentPreview({ comment, onReply, caption = false, reveal }) {
    const { _id, by, txt, likedBy = [], createdAt } = comment
    const user = useSelector(state => state.userModule.user)
    const [pending, setPending] = useState(false)
    const [error, setError] = useState('')
    const liked = !caption && likedBy.some(person => person._id === user?._id)

    async function toggleLike() {
        if (!user?._id) return setError('Log in to like comments.')
        if (pending) return
        setPending(true)
        setError('')
        try {
            if (liked) await removeCommentLike(_id)
            else await addCommentLike(_id)
        } catch (err) {
            setError(err.response?.status === 401 ? 'Please log in again.' : 'Could not update like. Try again.')
        } finally {
            setPending(false)
        }
    }

    return (
        <div className="comment-preview" ref={reveal}>
            <img src={by.imgUrl} alt="" />
            <div>
                <p><Link to={`/user/${by._id}`}>{by.username || by.fullname}</Link>{' '}
                    <bdi dir="auto">{txt}</bdi>
                </p>
                {!caption && <div className="comment-meta">
                    <time>{relativeTime(createdAt)}</time>
                    {likedBy.length > 0 && <span>{likedBy.length} {likedBy.length === 1 ? 'like' : 'likes'}</span>}
                    <button onClick={() => onReply(comment)}>Reply</button>
                </div>}
                {error && <small role="alert">{error}</small>}
            </div>
            {!caption && <button disabled={pending} onClick={toggleLike}
                aria-label={liked ? 'Unlike comment' : 'Like comment'} aria-pressed={liked}>
                <Heart size={14} />
            </button>}
        </div>
    )
}
