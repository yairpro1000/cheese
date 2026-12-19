import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { uploadService } from '../services/upload.service'
import { addStory } from '../store/actions/story.actions'

export function CreatePostModal({ user, onClose, onShared }) {
    const dialog = useRef(null)
    const picker = useRef(null)
    const cache = useRef(new Map())
    const [files, setFiles] = useState([])
    const [index, setIndex] = useState(0)
    const [editing, setEditing] = useState(false)
    const [txt, setTxt] = useState('')
    const [status, setStatus] = useState('')
    const [error, setError] = useState('')
    const author = user.username || user.fullname

    useEffect(() => {
        const el = dialog.current
        el.showModal()
        return () => el.close()
    }, [])

    function close() {
        if (!status && (!files.length || window.confirm('Discard this post?'))) onClose()
    }

    function select(list) {
        const more = Array.from(list)
        if (!more.length || status || editing) return
        if (files.length + more.length > 10) return setError('Choose up to 10 items.')
        if (more.some(f => !/^(image\/(jpeg|png|webp)|video\/)/.test(f.type))) {
            return setError('Choose JPEG, PNG, WebP or video files.')
        }
        setError('')
        setIndex(files.length)
        setFiles([...files, ...more])
    }

    function remove() {
        cache.current.delete(files[index])
        setIndex(Math.max(0, index - 1))
        setFiles(files.filter((_, i) => i !== index))
        setError('')
    }

    async function share() {
        if (status || !files.length) return
        setError('')
        try {
            const media = []
            for (const file of files) {
                setStatus('Uploading ' + (media.length + 1) + ' of ' + files.length)
                if (!cache.current.has(file)) {
                    const data = await uploadService.uploadMedia(file)
                    const { url, type } = data
                    if (!url || !['image', 'video'].includes(type)) throw Error('Invalid upload')
                    cache.current.set(file, { url, type })
                }
                media.push(cache.current.get(file))
            }
            setStatus('Sharing…')
            await addStory({ txt: txt.trim(), media })
        } catch (err) {
            setError(err.response?.status === 401
                ? 'Your session expired. Sign in again before sharing.'
                : err.response?.data?.error || 'Couldn’t share your post. Check the files and try again.')
            setStatus('')
            return
        }
        onShared()
    }

    return <dialog className="post-dialog" ref={dialog} aria-labelledby="post-title"
        onCancel={ev => { ev.preventDefault(); close() }}
        onClick={ev => { if (ev.target === dialog.current) close() }}>
        <div className="post-shell">
            <header>
                {editing ? <button disabled={!!status} aria-label="Back" onClick={() => setEditing(false)}>←</button>
                    : <button aria-label="Close" onClick={close}>×</button>}
                <strong id="post-title">Create new post</strong>
                {!!files.length && <button className="post-action" disabled={!!status}
                    onClick={editing ? share : () => setEditing(true)}>{editing ? 'Share' : 'Next'}</button>}
            </header>
            <input hidden ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp,video/*"
                onChange={ev => { select(ev.target.files); ev.target.value = '' }} />
            <div className="post-body">
                <div className="post-stage" onDragOver={ev => ev.preventDefault()}
                    onDrop={ev => { ev.preventDefault(); select(ev.dataTransfer.files) }}>
                    {!files.length ? <>
                        <svg width="96" height="80" viewBox="0 0 96 80" fill="white" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
                            <g transform="rotate(-10 35 32)"><rect x="6" y="8" width="58" height="48" rx="7"/>
                            <circle cx="22" cy="22" r="5"/><path d="M7 46 24 33 33 41 47 25 63 41" fill="none"/></g>
                            <g transform="rotate(9 64 49)"><rect x="39" y="26" width="51" height="44" rx="8"/>
                            <path d="M59 38 74 48 59 58Z" fill="currentColor"/></g>
                        </svg>
                        <span>Drag photos and videos here</span>
                        <button className="post-pick" onClick={() => picker.current.click()}>Select from device</button>
                    </> : <>
                        <FilePreview file={files[index]} />
                        {files.length > 1 && <nav aria-label="Preview">
                            <button aria-label="Previous" disabled={!index} onClick={() => setIndex(index - 1)}>‹</button>
                            {index + 1} / {files.length}
                            <button aria-label="Next item" disabled={index === files.length - 1} onClick={() => setIndex(index + 1)}>›</button>
                        </nav>}
                        {!editing && <footer>
                            <button onClick={remove}>Remove</button>
                            <button disabled={files.length === 10} onClick={() => picker.current.click()}>＋ Add more</button>
                        </footer>}
                    </>}
                </div>
                {editing && <section>
                    <strong>{user.imgUrl && <img src={user.imgUrl} alt="" />}{author}</strong>
                    <textarea aria-label="Caption" placeholder="Write a caption…" value={txt} maxLength={2200}
                        disabled={!!status} onChange={ev => setTxt(ev.target.value)} />
                    <small>{txt.length} / 2,200</small>
                </section>}
            </div>
            {status && <div role="status">{status}</div>}
            {error && <div role="alert">{error}</div>}
        </div>
    </dialog>
}

function FilePreview({ file }) {
    const ref = useRef(null)
    useEffect(() => {
        const url = URL.createObjectURL(file)
        ref.current.src = url
        return () => URL.revokeObjectURL(url)
    }, [file])
    return file.type.startsWith('video/') ? <video controls playsInline ref={ref} /> : <img ref={ref} alt={file.name} />
}

CreatePostModal.propTypes = {
    user: PropTypes.shape({
        username: PropTypes.string,
        fullname: PropTypes.string,
        imgUrl: PropTypes.string
    }).isRequired,
    onClose: PropTypes.func.isRequired,
    onShared: PropTypes.func.isRequired
}

FilePreview.propTypes = {
    file: PropTypes.instanceOf(File).isRequired
}
