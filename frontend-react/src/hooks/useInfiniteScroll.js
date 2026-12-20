import { useEffect, useRef } from 'react'

export function useInfiniteScroll({ onLoadMore, enabled, root = null, margin = 600, cursor }) {
    const sentinelRef = useRef(null)

    useEffect(() => {
        const sentinel = sentinelRef.current
        if (!enabled || !sentinel) return

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) onLoadMore()
        }, { root, rootMargin: `0px 0px ${margin}px 0px` })

        observer.observe(sentinel)
        return () => observer.disconnect()
        // Check again if a short page leaves the sentinel in view.
    }, [enabled, root, margin, onLoadMore, cursor])

    return sentinelRef
}
