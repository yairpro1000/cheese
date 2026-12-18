import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Smile } from 'lucide-react'

export function StoryComments({ story }) {
    const [txt, setTxt] = useState('')
    const [isExpanded, setIsExpanded] = useState(false)

    const comments = story.comments || []
    const displayedComments = isExpanded
        ? comments
        : comments.slice(-2)

    return (
        <section className="story-comments">

            {comments.length > 2 && (
                <button
                    className="toggle-comments-btn"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    {isExpanded
                        ? 'Hide comments'
                        : `View all ${comments.length} comments`}
                </button>
            )}

            <ul className="comment-list">
                {displayedComments.map(comment => (
                    <li key={comment.id}>
                        <p>
                            <Link to={`/user/${comment.by._id}`}>
                                {comment.by.username || comment.by.fullname}
                            </Link>
                            {comment.txt}
                        </p>

                        <button aria-label="Like comment">
                            <Heart size={14} />
                        </button>
                    </li>
                ))}
            </ul>

            <form
                className="comment-form"
                onSubmit={ev => ev.preventDefault()}
            >
                <input
                    type="text"
                    placeholder="Add a comment..."
                    aria-label="Add a comment"
                    value={txt}
                    onChange={ev => setTxt(ev.target.value)}
                />

                {txt.trim() && (
                    <button className="post-btn" type="submit">
                        Post
                    </button>
                )}

                <button type="button" aria-label="Add emoji">
                    <Smile size={14} />
                </button>
            </form>

        </section>
    )
}