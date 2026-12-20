import PropTypes from 'prop-types'
import { useEffect } from 'react'
import { useSelector } from 'react-redux'

import { loadMoreStories } from '../store/actions/story.actions'
import { useInfiniteScroll } from '../hooks/useInfiniteScroll'
import { FollowingStories } from '../cmps/FollowingStories'
import { StoryList } from '../cmps/StoryList'

export function StoryIndex({ paused }) {
    const { stories, loading, hasMore, error, nextCursor } = useSelector(state => state.storyModule)

    useEffect(() => {
        loadMoreStories(true)
    }, [])

    const sentinelRef = useInfiniteScroll({
        onLoadMore: loadMoreStories,
        enabled: !paused && hasMore && !loading && !error,
        cursor: nextCursor
    })

    return (
        <section className="story-index">
            <div className="story-feed">
                <FollowingStories />
                <StoryList stories={stories} paused={paused} />
                <div ref={sentinelRef} aria-hidden="true" />
                {loading && <p role="status">Loading posts…</p>}
                {error && <p role="alert">Couldn’t load posts. <button onClick={() => loadMoreStories()}>Retry</button></p>}
                {!hasMore && <p role="status">{stories.length ? 'You’re all caught up' : 'No posts yet.'}</p>}
            </div>
        </section>
    )
}

StoryIndex.propTypes = { paused: PropTypes.bool }
