import { useState } from 'react'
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
    const { by, txt } = story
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

                    <div className="story-caption">
                        <strong>{by.username || by.fullname}</strong>
                        <span>{txt}</span>
                    </div>

                    <StoryComments story={story} />

                    <StoryActions
                        story={story}
                        isLiked={isLiked}
                        onToggleLike={onToggleLike}
                    />

                </section>

            </article>
        </Modal>
    )
}