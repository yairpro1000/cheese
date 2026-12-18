import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function StoryCarousel({ story }) {
    const [currIdx, setCurrIdx] = useState(0)
    const elTrack = useRef(null)

    const images = story.imgUrls?.length
        ? story.imgUrls
        : [story.imgUrl]

    function onGoToImage(idx) {
        const track = elTrack.current

        track.scrollTo({
            left: idx * track.clientWidth,
            behavior: 'smooth'
        })
    }

    function onScroll() {
        const track = elTrack.current
        const idx = Math.round(track.scrollLeft / track.clientWidth)

        setCurrIdx(idx)
    }

    return (
        <section className="story-carousel">

            <div
                className="carousel-track"
                ref={elTrack}
                onScroll={onScroll}
            >
                {images.map((img, idx) => (
                    <Link
                        key={idx}
                        to={`/story/${story._id}`}
                        className="carousel-slide"
                    >
                        <img
                            className="story-img"
                            src={img}
                            alt={story.txt}
                            draggable={false}
                        />
                    </Link>
                ))}
            </div>

            {currIdx > 0 && (
                <button
                    className="carousel-btn prev-btn"
                    onClick={() => onGoToImage(currIdx - 1)}
                    aria-label="Previous image"
                >
                    <ChevronLeft size={18} />
                </button>
            )}

            {currIdx < images.length - 1 && (
                <button
                    className="carousel-btn next-btn"
                    onClick={() => onGoToImage(currIdx + 1)}
                    aria-label="Next image"
                >
                    <ChevronRight size={18} />
                </button>
            )}

            {images.length > 1 && (
                <div className="carousel-dots">
                    {images.map((img, idx) => (
                        <button
                            key={idx}
                            className={idx === currIdx ? 'active' : ''}
                            onClick={() => onGoToImage(idx)}
                            aria-label={`Go to image ${idx + 1}`}
                        />
                    ))}
                </div>
            )}

        </section>
    )
}