import { useState } from 'react'
import { useSelector } from 'react-redux'
import { CreatePostModal } from './cmps/CreatePostModal'
import { showSuccessMsg } from './services/event-bus.service'
import { Routes, Route, Navigate, useLocation, useNavigate, useMatch } from 'react-router'

import { AboutUs } from './pages/AboutUs'
import { StoryIndex } from './pages/StoryIndex.jsx'
import { ChatApp } from './pages/Chat.jsx'
import { StoryDetails } from './pages/StoryDetails'
import { UserDetails } from './pages/UserDetails'

import { AppSidebar } from './cmps/AppSidebar'
import { UserMsg } from './cmps/UserMsg.jsx'
import { LoginSignup } from './pages/LoginSignup.jsx'


export function RootCmp() {
    const [creating, setCreating] = useState(false)
    const user = useSelector(state => state.userModule.user)
    const navigate = useNavigate()
    const location = useLocation()
    const isAuthPage = useMatch('/auth/*')
    const backgroundLocation = location.state?.backgroundLocation
    const feedPaused = !!backgroundLocation || creating

    function onShared() {
        setCreating(false)
        navigate('/')
        window.scrollTo(0, 0)
        showSuccessMsg('Post shared')
    }

    if (isAuthPage) {
        return (
            <Routes>
                <Route path="/auth/login" element={<LoginSignup key="login" />} />
                <Route path="/auth/signup" element={<LoginSignup key="signup" signup />} />
                <Route path="/auth/*" element={<Navigate replace to="/auth/login" />} />
            </Routes>
        )
    }

    return (
        <div className="main-container">
            <AppSidebar onCreate={() => setCreating(true)} />
            {creating && user && (
                <CreatePostModal user={user} onClose={() => setCreating(false)} onShared={onShared} />
            )}
            <UserMsg />

            <main>
                <Routes location={backgroundLocation || location}>
                    <Route path="" element={<StoryIndex paused={feedPaused} />} />
                    <Route path="about" element={<AboutUs />} />
                    <Route path="story" element={<StoryIndex paused={feedPaused} />} />
                    <Route path="story/:storyId" element={<StoryDetails />} />
                    <Route path="user/:id" element={<UserDetails covered={!!backgroundLocation} />} />
                    <Route path="chat" element={<ChatApp />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                {backgroundLocation && (
                    <Routes>
                        <Route path="story/:storyId" element={<StoryDetails />} />
                    </Routes>
                )}
            </main>
        </div>
    )
}
