import { useEffect, useRef, useState } from 'react'
import { Swiper, SwiperSlide, useSwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

import { AnimatedHeart } from './AnimatedHeart'

export function StoryCarousel({ story, onLike, paused = false }) {
    const [heartKey, setHeartKey] = useState(0)
    const media = story.media?.filter(item => item?.url && (item.type === 'image' || item.type === 'video'))
    if (!media?.length) return null

    function onDoubleTap(ev) {
        setHeartKey(prev => prev + 1)
        onLike(ev, true)
    }

    return (
        <section className="story-carousel">
            <Swiper
                modules={[Navigation, Pagination]}
                navigation={media.length > 1}
                pagination={media.length > 1 ? {
                    clickable: true,
                    dynamicBullets: true,
                    dynamicMainBullets: 3
                } : false}
                grabCursor
                onDoubleClick={onDoubleTap}
            >
                {media.map(({ type, url, posterUrl }, idx) => (
                    <SwiperSlide key={url + idx}>
                        {type === 'video' ? (
                            <StoryVideo url={url} posterUrl={posterUrl} paused={paused}
                                label={story.txt || 'Story video'} />
                        ) : (
                            <img
                                className="story-media-item"
                                src={url}
                                alt={story.txt || ''}
                            />
                        )}
                    </SwiperSlide>
                ))}
            </Swiper>

            {heartKey > 0 && <AnimatedHeart key={heartKey}/>}
        </section>
    )
}

function StoryVideo({ url, posterUrl, label, paused }) {
    const videoRef = useRef(null)
    const { isActive } = useSwiperSlide()

    useEffect(() => {
        if (paused || !isActive) videoRef.current.pause()
    }, [paused, isActive])

    return (
        <video
            ref={videoRef}
            className="story-media-item"
            src={url}
            poster={posterUrl}
            aria-label={label}
            controls
            playsInline
            preload="metadata"
        />
    )
}
