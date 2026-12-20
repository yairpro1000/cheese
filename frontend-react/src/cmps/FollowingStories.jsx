import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { FreeMode, Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/free-mode'
import 'swiper/css/navigation'
import { userService } from '../services/user'

export function FollowingStories() {
    const user = useSelector(state => state.userModule.user)
    const [profile, setProfile] = useState(null)

    useEffect(() => {
        // Sessions saved before the following list was included only have a user ID.
        if (!user?._id || user.following) return
        let current = true
        userService.getById(user._id).then(account => {
            if (current) setProfile(account)
        }).catch(() => {
            if (current) setProfile(null)
        })
        return () => { current = false }
    }, [user])

    const following = user?.following ?? (user && profile?._id === user._id ? profile.following : [])
    if (!following?.length) return null

    return (
        <nav className="following-stories" aria-label="People you follow">
            <Swiper modules={[FreeMode, Navigation]} slidesPerView="auto" spaceBetween={10}
                breakpoints={{ 768: { slidesPerView: 6, spaceBetween: 16 } }}
                freeMode={{ enabled: true, sticky: true }} navigation watchOverflow>
                {following.map(({ _id, username, fullname, imgUrl }) => (
                    <SwiperSlide key={_id}>
                        <Link to={`/user/${_id}`} title={fullname || username}>
                            <span className="story-ring"><img src={imgUrl} alt="" /></span>
                            <span className="story-name">{username || fullname}</span>
                        </Link>
                    </SwiperSlide>
                ))}
            </Swiper>
        </nav>
    )
}
