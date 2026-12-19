import { useState } from 'react'
import { useSelector } from 'react-redux'
import { addStoryLike, removeStoryLike } from '../store/actions/story.actions'
import { showErrorMsg } from '../services/event-bus.service'

export function useStoryLike(story) {
    const user = useSelector(state => state.userModule.user)
    const [isSavingLike, setIsSavingLike] = useState(false)
    const isLiked = !!user && !!story?.likedBy?.some(
        userWhoLiked => userWhoLiked._id === user._id
    )

    async function onToggleLike(ev, isDoubleClick = false) {
        if (!user) return showErrorMsg('Please log in to like a post')
        if (isSavingLike) return

        try {
            setIsSavingLike(true)

            if (isLiked && !isDoubleClick) await removeStoryLike(story._id)
            else await addStoryLike(story._id)
        }
        catch (err) {
            showErrorMsg('Cannot update like')
        }
        finally {
            setIsSavingLike(false)
        }
    }

    return { isLiked, onToggleLike }
}
