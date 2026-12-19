import { useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

import { AnimatedHeart } from './AnimatedHeart'

export function StoryCarousel({ story, onLike, onImgLoad }) {
    const images = story.imgUrls?.length
        ? story.imgUrls
        : [story.imgUrl]

    const [heartKey, setHeartKey] = useState(0)

    function onDoubleTap(ev) {
        setHeartKey(prev => prev + 1)
        onLike(ev, true)
    }

    return (
        <section className="story-carousel">
            <Swiper
                modules={[Navigation, Pagination]}
                navigation
                pagination={images.length > 1 ? {
                    clickable: true,
                    dynamicBullets: true,
                    dynamicMainBullets: 3
                } : false}
                grabCursor
                onDoubleClick={onDoubleTap}
            >
                {images.map((img, idx) => (
                    <SwiperSlide key={idx}>
                        <img
                            className="story-img"
                            src={img}
                            alt={story.txt}
                            onLoad={idx === 0 ? onImgLoad : undefined}
                        />
                    </SwiperSlide>
                ))}
            </Swiper>

            {heartKey > 0 && <AnimatedHeart key={heartKey}/>}
        </section>
    )
}