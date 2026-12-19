import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, Bookmark, Camera, Clapperboard, Copy, Grid3X3, Heart, Link2, MessageCircle, Pin, SquareUserRound } from 'lucide-react'
import { userService } from '../services/user'
import { storyService } from '../services/story'
import { patchSession } from '../store/actions/user.actions'
import { Modal } from '../cmps/Modal'
import { MediaUploader } from '../cmps/MediaUploader'

const tabs = { Posts: Grid3X3, Reels: Clapperboard, Saved: Bookmark, Tagged: SquareUserRound }

export function UserDetails({ covered }) {
    const { id } = useParams()
    return <Profile key={id} id={id} covered={covered} />
}

function Profile({ id, covered }) {
    const viewer = useSelector(state => state.userModule.user)
    const own = viewer?._id === id
    const navigate = useNavigate()
    const [account, setAccount] = useState(null)
    const [dialog, setDialog] = useState('')
    const [section, setSection] = useState('Posts')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const tab = section === 'Saved' && !own ? 'Posts' : section

    useEffect(() => {
        if (covered) return
        let active = true
        userService.getById(id).then(data => {
            if (active) setAccount(data)
        }).catch(() => {
            if (active) setError('Could not load this profile.')
        })
        return () => { active = false }
    }, [id, covered, viewer?._id])

    if (!account) return <p className="profile-message">{error || 'Loading profile…'}</p>
    const { username, fullname, imgUrl, bio, website, category, isVerified, followers = [], following = [] } = account
    const follows = followers.some(person => person._id === viewer?._id)

    async function toggleFollow() {
        if (!viewer) return navigate('/auth/login')
        setBusy(true)
        setError('')
        try {
            patchSession(await userService.setFollowing(id, !follows))
            setAccount(await userService.getById(id))
        } catch (err) {
            setError(err.response?.data?.error || 'Could not update following.')
        } finally {
            setBusy(false)
        }
    }

    function onEdited(updated) {
        patchSession(updated)
        setAccount({ ...account, ...updated })
        setDialog('')
    }

    return (
        <section className="profile">
            <header className="profile-header">
                <img className="profile-avatar" src={imgUrl} alt={fullname} />
                <div className="profile-title">
                    <h1>{username}</h1>
                    {isVerified && <BadgeCheck aria-label="Verified" fill="#0095f6" stroke="white" />}
                    {own ? <button onClick={() => setDialog('edit')}>Edit profile</button> :
                        <button className={follows ? '' : 'primary'} disabled={busy} onClick={toggleFollow}>
                            {follows ? 'Following' : 'Follow'}
                        </button>}
                </div>
                <div className="profile-counts">
                    <span><b>{account.postCount}</b> posts</span>
                    <button onClick={() => setDialog('followers')}><b>{followers.length}</b> followers</button>
                    <button onClick={() => setDialog('following')}><b>{following.length}</b> following</button>
                </div>
                <div className="profile-bio">
                    <strong>{fullname}</strong>
                    {category && <div>{category}</div>}
                    {bio && <p>{bio}</p>}
                    {/^https?:\/\//i.test(website) && <a href={website} target="_blank" rel="noreferrer">
                        <Link2 size={16} />{website.replace(/^https?:\/\//i, '')}
                    </a>}
                    {error && <p role="alert">{error}</p>}
                </div>
            </header>
            <nav className="profile-tabs" aria-label="Profile content">
                {Object.entries(tabs).map(([name, Icon]) => (name !== 'Saved' || own) &&
                    <button key={name} aria-pressed={tab === name} onClick={() => setSection(name)}>
                        <Icon size={20} />{name}
                    </button>)}
            </nav>
            <ProfileGrid key={tab} id={id} tab={tab} covered={covered} />
            {dialog === 'edit' && own && <EditProfile account={account} onClose={() => setDialog('')} onSave={onEdited} />}
            {['followers', 'following'].includes(dialog) &&
                <Modal className="profile-dialog" title={dialog} onClose={() => setDialog('')}>
                    <h2>{dialog === 'followers' ? 'Followers' : 'Following'}</h2>
                    <div className="profile-people">
                        {!account[dialog]?.length && <p>No accounts yet.</p>}
                        {account[dialog]?.map(person =>
                            <Link key={person._id} to={'/user/' + person._id} onClick={() => setDialog('')}>
                                <img src={person.imgUrl} alt="" />
                                <span><strong>{person.username}</strong>{person.fullname}</span>
                            </Link>)}
                    </div>
                </Modal>}
        </section>
    )
}

function ProfileGrid({ id, tab, covered }) {
    const location = useLocation()
    const [posts, setPosts] = useState(null)
    const [failed, setFailed] = useState(false)
    useEffect(() => {
        if (covered) return
        let active = true
        const filter = tab === 'Tagged' ? { taggedId: id } : tab === 'Saved' ? { savedBy: id } : { authorId: id }
        storyService.query(filter).then(items => {
            if (!active) return
            setFailed(false)
            setPosts(tab === 'Reels' ? items.filter(item => item.isReel) : items)
        }).catch(() => { if (active) setFailed(true) })
        return () => { active = false }
    }, [id, tab, covered])

    if (failed) return <p className="profile-message" role="alert">Could not load posts.</p>
    if (!posts) return <p className="profile-message">Loading…</p>
    if (!posts.length) return <div className="profile-message"><Camera /><p>
        {{ Posts: 'No posts yet', Reels: 'No reels yet', Tagged: 'No tagged posts yet', Saved: 'No saved posts yet' }[tab]}
    </p></div>

    return <div className="profile-grid">
        {posts.map(story => {
            const first = story.media?.[0]
            const video = first?.type === 'video'
            const Icon = story.isPinned && tab === 'Posts' ? Pin : story.media?.length > 1 ? Copy : video ? Clapperboard : null
            return <Link key={story._id} to={'/story/' + story._id} state={{ backgroundLocation: location }}
                aria-label={story.txt || 'Open post'}>
                {video && !first.posterUrl ? <video src={first.url} preload="metadata" playsInline muted /> :
                    <img src={first?.posterUrl || first?.url || story.imgUrl} alt="" loading="lazy" />}
                {Icon && <Icon className="tile-icon" size={20} />}
                <span><Heart fill="white" />{story.likedBy?.length || 0}<MessageCircle fill="white" />{story.commentsCount || 0}</span>
            </Link>
        })}
    </div>
}

function EditProfile({ account, onClose, onSave }) {
    const [imgUrl, setImgUrl] = useState(account.imgUrl)
    const [uploading, setUploading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    async function submit(ev) {
        ev.preventDefault()
        const fields = Object.fromEntries(new FormData(ev.currentTarget))
        setSaving(true)
        try {
            onSave(await userService.editProfile(account._id, { ...fields, imgUrl }))
        } catch (err) {
            setError(err.response?.data?.error || 'Could not save your profile.')
            setSaving(false)
        }
    }

    return <Modal className="profile-dialog" title="Edit profile" onClose={onClose}>
        <h2>Edit profile</h2>
        <form className="profile-edit" onSubmit={submit}>
            <div className="auth-photo">
                <img alt="" src={imgUrl} />
                <MediaUploader label="Change photo" accept="image/*" multiple={false}
                    onUploading={setUploading} onUploaded={([photo]) => setImgUrl(photo.url)} />
            </div>
            <label>Name<input name="fullname" defaultValue={account.fullname} maxLength={80} required /></label>
            <label>Category<input name="category" defaultValue={account.category} maxLength={50} /></label>
            <label>Bio<textarea name="bio" defaultValue={account.bio} maxLength={150} rows={3} /></label>
            <label>Website<input name="website" type="url" defaultValue={account.website} placeholder="https://" maxLength={300} /></label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" onClick={onClose}>Cancel</button>
        </form>
    </Modal>
}

UserDetails.propTypes = { covered: PropTypes.bool }
Profile.propTypes = { id: PropTypes.string.isRequired, covered: PropTypes.bool }
ProfileGrid.propTypes = { ...Profile.propTypes, tab: PropTypes.string.isRequired }
EditProfile.propTypes = { account: PropTypes.object.isRequired, onSave: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired }
