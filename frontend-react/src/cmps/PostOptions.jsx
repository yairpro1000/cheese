import { useState } from 'react'
import PropTypes from 'prop-types'
import { createPortal } from 'react-dom'
import { useSelector } from 'react-redux'
import { Ellipsis, Link, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { Modal } from './Modal'
import { removeStory, updateStory } from '../store/actions/story.actions'
import { patchSession } from '../store/actions/user.actions'
import { showSuccessMsg } from '../services/event-bus.service'

export function PostOptions({ story, onDeleted }) {
    const user = useSelector(state => state.userModule.user)
    const owner = !!user && story.by._id === user._id
    const [mode, setMode] = useState('')
    const [txt, setTxt] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const url = new URL('/story/' + story._id, window.location.origin).href

    function open(next) {
        if (busy) return
        setMode(next)
        setError('')
        setTxt(story.txt || '')
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(url)
            setMode('copied')
        } catch {
            setMode('link')
        }
    }

    async function change(action) {
        if (!owner || busy) return
        setBusy(true)
        setError('')
        try {
            if (action === 'delete') {
                const result = await removeStory(story._id)
                patchSession({ _id: user._id, savedStoryIds: user.savedStoryIds?.filter(id => id !== story._id) })
                onDeleted?.()
                showSuccessMsg(result?.cleanupPending ? 'Post deleted. Some references could not be removed.' : 'Post deleted')
            } else {
                const changes = action === 'pin' ? { isPinned: !story.isPinned } : { txt }
                await updateStory({ _id: story._id, ...changes })
            }
            setMode('')
        } catch (err) {
            setError(err.response?.data?.error || 'Could not update this post. Try again.')
        } finally {
            setBusy(false)
        }
    }

    const title = { menu: 'Post options', edit: 'Edit post', delete: 'Delete post?', copied: 'Link copied', link: 'Post link' }[mode]
    return <>
        <button className="more-btn" aria-label="More options" onClick={() => open('menu')}><Ellipsis /></button>
        {mode && createPortal(
            <Modal className="post-options" title={title} onClose={() => open('')}>
                <h2>{title}</h2>
                {mode === 'menu' && <>
                    {owner && <>
                        <button onClick={() => open('edit')} disabled={busy}><Pencil /> Edit post</button>
                        <button onClick={() => change('pin')} disabled={busy}>
                            {story.isPinned ? <PinOff /> : <Pin />}
                            {story.isPinned ? 'Unpin from profile' : 'Pin to profile'}
                        </button>
                    </>}
                    <button onClick={copy} disabled={busy}><Link /> Copy link</button>
                    {owner && <button className="danger" onClick={() => open('delete')} disabled={busy}>
                        <Trash2 /> Delete post
                    </button>}
                </>}
                {mode === 'edit' && owner && <>
                    <textarea autoFocus aria-label="Caption" maxLength={2200} value={txt}
                        disabled={busy} onChange={ev => setTxt(ev.target.value)} />
                    <button className="primary" disabled={busy} onClick={() => change('edit')}>Save changes</button>
                </>}
                {mode === 'delete' && owner && <>
                    <p>This permanently removes the post and all its comments.</p>
                    <button className="danger" disabled={busy} onClick={() => change('delete')}>Delete permanently</button>
                </>}
                {mode === 'link' && <input readOnly aria-label="Post link" value={url} onFocus={ev => ev.target.select()} />}
                {error && <p role="alert">{error}</p>}
                <button disabled={busy} onClick={() => open('')}>{mode === 'copied' || mode === 'link' ? 'Done' : 'Cancel'}</button>
            </Modal>, document.body)}
    </>
}

PostOptions.propTypes = { story: PropTypes.object.isRequired, onDeleted: PropTypes.func }
