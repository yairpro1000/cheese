import { useEffect, useRef, useState } from 'react'
import { Swiper, SwiperSlide, useSwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

import { AnimatedHeart } from './AnimatedHeart'

const PLAY_THRESHOLD = 0.7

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
        const video = videoRef.current
        if (paused || !isActive) {
            video.pause()
            return
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.intersectionRatio >= PLAY_THRESHOLD) {
                video.play().catch(() => {
                    // Native controls remain available if the browser blocks autoplay.
                })
            } else {
                video.pause()
            }
        }, { threshold: PLAY_THRESHOLD })

        observer.observe(video)
        return () => {
            observer.disconnect()
            observer.takeRecords()
            video.pause()
        }
    }, [url, paused, isActive])

    return (
        <video
            ref={videoRef}
            className="story-media-item"
            src={url}
            poster={posterUrl}
            aria-label={label}
            muted
            loop
            controls
            playsInline
            preload="metadata"
        />
    )
}
