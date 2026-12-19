import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'

import { Modal } from './Modal'
import { StoryCarousel } from './StoryCarousel'
import { StoryActions } from './StoryActions'
import { StoryComments } from './StoryComments'

export function StoryDetailsModal({
    story,
    isLiked,
    onToggleLike,
    onClose
}) {
    const { by, likedBy = [] } = story
    const inputRef = useRef(null)
    const posted = new Date(story.createdAt || parseInt(story._id.slice(0, 8), 16) * 1000)
    const [imgDimensions, setImgDimensions] = useState(null)

    function onImgLoad(ev) {
        const { naturalWidth, naturalHeight } = ev.target

        setImgDimensions({
            width: naturalWidth,
            height: naturalHeight,
            ratio: naturalWidth / naturalHeight
        })
    }

    return (
        <Modal
            title="Post details"
            className="story-details-modal"
            onClose={onClose}
            style={imgDimensions && {
                '--img-width': `${imgDimensions.width}px`,
                '--img-height': `${imgDimensions.height}px`,
                '--img-ratio': imgDimensions.ratio
            }}
        >
            <article className="story-details">

                <section className="story-media">
                    <StoryCarousel
                        story={story}
                        onLike={onToggleLike}
                        onImgLoad={onImgLoad}
                    />
                </section>

                <section className="story-info">

                    <header className="story-header">
                        <Link to={`/user/${by._id}`}>
                            <img src={by.imgUrl} alt="" />
                            <span>{by.username || by.fullname}</span>
                        </Link>

                        <button aria-label="More options">
                            <Ellipsis />
                        </button>
                    </header>

                    <StoryComments key={story._id} story={story} inputRef={inputRef}>
                        <StoryActions
                            story={story}
                            isLiked={isLiked}
                            onToggleLike={onToggleLike}
                            onOpenDetails={() => inputRef.current.focus()}
                        />
                        <div className="story-stats">
                            <strong>{likedBy.length} {likedBy.length === 1 ? 'like' : 'likes'}</strong>
                            <time>{posted.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
                        </div>
                    </StoryComments>

                </section>

            </article>
        </Modal>
    )
}