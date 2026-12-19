import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Smile, X } from 'lucide-react'
import { addComment } from '../store/actions/comment.actions'

export function CommentForm({ storyId, inputRef, target, onCancel, onSaved, disabled }) {
    const user = useSelector(state => state.userModule.user)
    const [txt, setTxt] = useState(target ? '@' + target.name + ' ' : '')
    const [pending, setPending] = useState(false)
    const [error, setError] = useState('')
    const canPost = user?._id && txt.trim() && !pending && !disabled

    async function onSubmit(ev) {
        ev.preventDefault()
        if (!canPost) return
        setPending(true)
        setError('')
        try {
            const saved = await addComment({ storyId, txt, parentCommentId: target?.parentId })
            setTxt('')
            onSaved(saved)
        } catch (err) {
            setError(err.response?.status === 401 ? 'Session expired. Please log in again.'
                : err.response?.data?.error || 'Could not post your comment. Try again.')
        } finally {
            setPending(false)
        }
    }

    function onKeyDown(ev) {
        if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) onSubmit(ev)
    }

    return (
        <form className="comment-form" onSubmit={onSubmit}>
            {target && <div className="reply-target">
                Replying to @{target.name}
                <button type="button" disabled={pending} onClick={onCancel} aria-label="Cancel reply"><X size={16} /></button>
            </div>}
            {error && <small role="alert">{error}</small>}
            <div>
                <Smile size={24} aria-hidden="true" />
                <textarea ref={inputRef} dir="auto" rows="1" value={txt}
                    aria-label="Add a comment" readOnly={pending || !user?._id}
                    placeholder={user?._id ? 'Add a comment...' : 'Log in to comment'}
                    onChange={ev => setTxt(ev.target.value)} onKeyDown={onKeyDown} />
                <button disabled={!canPost}>Post</button>
            </div>
        </form>
    )
}
