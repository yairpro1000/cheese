import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { loadComments } from '../store/actions/comment.actions'
import { CommentPreview } from './CommentPreview'
import { CommentForm } from './CommentForm'

export function StoryComments({ story, inputRef, children }) {
    const { comments, storyId, loading, error } = useSelector(state => state.commentModule)
    const [target, setTarget] = useState(null)
    const [expanded, setExpanded] = useState({})
    const [savedId, setSavedId] = useState(null)
    const savedRef = useRef(null)
    const busy = storyId !== story._id || loading

    useEffect(() => {
        loadComments({ storyId: story._id })
    }, [story._id])

    useEffect(() => {
        if (target) inputRef.current.focus()
    }, [target, inputRef])

    useEffect(() => {
        savedRef.current?.scrollIntoView({ block: 'nearest' })
    }, [savedId])

    function onReply(comment) {
        if (inputRef.current.readOnly) return inputRef.current.focus()
        setTarget({
            id: comment._id,
            name: comment.by.username || comment.by.fullname,
            parentId: comment.parentCommentId || comment._id
        })
    }

    function onSaved({ _id, parentCommentId }) {
        if (parentCommentId) setExpanded(prev => ({ ...prev, [parentCommentId]: true }))
        setTarget(null)
        setSavedId(_id)
    }

    const roots = []
    const threads = {}
    for (const comment of comments) {
        if (comment.storyId !== story._id) continue
        const parent = comment.parentCommentId
        if (!parent) roots.push(comment)
        else (threads[parent] ??= []).push(comment)
    }

    function preview(comment) {
        return <CommentPreview comment={comment} onReply={onReply}
            reveal={savedId === comment._id ? savedRef : null} />
    }

    return (
        <>
            <section className="story-comments">
                {story.txt && <CommentPreview comment={story} caption />}
                {busy ? <p>Loading comments…</p>
                    : error ? <p role="alert">Could not load comments. <button onClick={() => loadComments({ storyId })}>Retry</button></p>
                    : !roots.length && <p>No comments yet.</p>}
                <ul>
                    {roots.map(comment => {
                        const id = comment._id
                        const replies = threads[id] || []
                        return (
                            <li key={id}>
                                {preview(comment)}
                                {replies.length > 0 && <div className="replies">
                                    <button aria-expanded={!!expanded[id]}
                                        onClick={() => setExpanded(prev => ({ ...prev, [id]: !prev[id] }))}>
                                        {expanded[id] ? 'Hide replies' : `View replies (${replies.length})`}
                                    </button>
                                    {expanded[id] && <ul>
                                        {replies.sort((a, b) => a.createdAt - b.createdAt).map(reply =>
                                            <li key={reply._id}>{preview(reply)}</li>)}
                                    </ul>}
                                </div>}
                            </li>
                        )
                    })}
                </ul>
            </section>
            {children}
            <CommentForm key={target?.id || 'root'} storyId={story._id} inputRef={inputRef}
                target={target} onCancel={() => setTarget(null)} onSaved={onSaved} disabled={busy || error} />
        </>
    )
}
