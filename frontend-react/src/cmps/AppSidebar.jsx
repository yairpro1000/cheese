import PropTypes from 'prop-types'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useNavigate } from 'react-router'
import { useSelector } from 'react-redux'

import { logout } from '../store/actions/user.actions'
import { showErrorMsg } from '../services/event-bus.service'

import cheeseLogo from '../assets/imgs/cheese-logo.png'
import {
    House,
    Clapperboard,
    Send,
    Search,
    Heart,
    Plus,
    LogOut,
    LogIn,
    Info,
} from 'lucide-react'

export function AppSidebar({ onCreate }) {
    const user = useSelector(state => state.userModule.user)
    const navigate = useNavigate()
    const [isExpanded, setIsExpanded] = useState(false)

    function onCollapse() {
        setIsExpanded(false)
        document.activeElement?.blur()
    }

    async function onLogout() {
        try {
            await logout()
            navigate('/auth/login', { replace: true })
        } catch (err) {
            showErrorMsg('Cannot logout')
        }
    }

    return (
        <aside
            className={`app-sidebar ${isExpanded ? 'is-expanded' : ''}`}
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
            onClick={onCollapse}
        >
            <Link to="/" className="logo" aria-label="Cheese">
                <img src={cheeseLogo} alt="" />
                <span>Cheese</span>
            </Link>

            <nav className="sidebar-nav">
                <NavLink to="/" className="home-btn">
                    {({ isActive }) => <>
                        {isActive ? (
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M1 11a4 4 0 0 1 1.3-3L10 1.6a3 3 0 0 1 4 0L21.7 8a4 4 0 0 1 1.3 3v9a3 3 0 0 1-3 3h-4a1 1 0 0 1-1-1v-7a3 3 0 0 0-6 0v7a1 1 0 0 1-1 1H4a3 3 0 0 1-3-3Z" />
                            </svg>
                        ) : <House />}
                        <span>Home</span>
                    </>}
                </NavLink>

                <button className="reels-btn" disabled>
                    <Clapperboard />
                    <span>Reels</span>
                </button>

                <NavLink to="/chat" className="messages-btn">
                    <Send />
                    <span>Messages</span>
                </NavLink>

                <button className="search-btn" disabled>
                    <Search />
                    <span>Search</span>
                </button>

                <button className="notifications-btn" disabled>
                    <Heart />
                    <span>Notifications</span>
                </button>

                <button className="create-btn" aria-label="Create post"
                    onClick={() => user ? onCreate() : navigate('/auth/login')}>
                    <Plus />
                    <span>Create</span>
                </button>

                {user && (
                    <NavLink to={`/user/${user._id}`} className="profile-btn">
                        <img src={user.imgUrl} alt="" />
                        <span>Profile</span>
                    </NavLink>
                )}
            </nav>

            <div className="sidebar-bottom">
                <NavLink to="/about" className="about-btn" aria-label="About" title="About">
                    <Info />
                    <span>About</span>
                </NavLink>
                {user ? (
                    <button onClick={onLogout} aria-label="Log out">
                        <LogOut />
                        <span>Logout</span>
                    </button>
                ) : (
                    <NavLink to="/auth/login" aria-label="Log in">
                        <LogIn />
                        <span>Login</span>
                    </NavLink>
                )}
            </div>
        </aside>
    )
}

AppSidebar.propTypes = {
    onCreate: PropTypes.func.isRequired
}
