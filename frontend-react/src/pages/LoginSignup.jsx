import PropTypes from 'prop-types'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, UserRound } from 'lucide-react'
import { login, signup as createAccount } from '../store/actions/user.actions'
import { MediaUploader } from '../cmps/MediaUploader'
import cheeseLogo from '../assets/imgs/cheese-color-logo-only.png'

export function LoginSignup({ signup = false }) {
    const navigate = useNavigate()
    const [visible, setVisible] = useState(false)
    const [saving, setSaving] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [imgUrl, setImgUrl] = useState('')
    const [error, setError] = useState('')
    const action = signup ? 'Sign up' : 'Log in'

    async function onSubmit(ev) {
        ev.preventDefault()
        if (saving || uploading) return
        const data = new FormData(ev.currentTarget)
        const username = data.get('username').trim()
        const password = data.get('password')
        setError('')
        setSaving(true)
        try {
            if (signup) {
                await createAccount({
                    username, password, fullname: data.get('fullname').trim(),
                    imgUrl: imgUrl || 'https://i.pravatar.cc/150?u=' + encodeURIComponent(username)
                })
            } else {
                await login({ username, password })
            }
            navigate('/', { replace: true })
        } catch (err) {
            setError(err.response?.data?.error || 'Couldn’t connect to Cheese. Please try again.')
            setSaving(false)
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="auth-title">
                <Link to="/" className="auth-logo" aria-label="Cheese home">
                    <img src={cheeseLogo} alt="" />
                    <span>Cheese</span>
                </Link>
                <h1 id="auth-title">{signup ? 'Create your account' : 'Welcome back'}</h1>
                <form onSubmit={onSubmit}>
                    {signup && <>
                        <div className="auth-photo">
                            {imgUrl ? <img src={imgUrl} alt="Profile preview" /> : <UserRound size={22} />}
                            <MediaUploader multiple={false} accept="image/jpeg,image/png,image/webp"
                                label={imgUrl ? 'Change photo' : 'Add profile photo (optional)'}
                                onUploading={setUploading} onUploaded={([photo]) => setImgUrl(photo.url)} />
                        </div>
                        <label>Full name
                            <input name="fullname" autoComplete="name" required />
                        </label>
                    </>}
                    <label>Username
                        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
                    </label>
                    <div className="auth-password">
                        <label htmlFor="password">Password</label>
                        <input id="password" name="password" type={visible ? 'text' : 'password'}
                            autoComplete={signup ? 'new-password' : 'current-password'} required />
                        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
                            onClick={() => setVisible(!visible)}>
                            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                    </div>
                    {error && <p role="alert">{error}</p>}
                    <button className="auth-submit" disabled={saving || uploading}>
                        {saving ? (signup ? 'Creating account…' : 'Logging in…') : action}
                    </button>
                </form>
                <p className="auth-switch">
                    {signup ? 'Already have an account?' : 'Don’t have an account?'}{' '}
                    <Link to={signup ? '/auth/login' : '/auth/signup'}>{signup ? 'Log in' : 'Sign up'}</Link>
                </p>
            </section>
        </main>
    )
}

LoginSignup.propTypes = { signup: PropTypes.bool }
