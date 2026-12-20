export const initialPage = {
    nextCursor: null,
    hasMore: true,
    loading: false,
    error: false
}

// Existing items may already include writes made while the page was loading.
export function mergePage(current, { items, nextCursor }) {
    const ids = new Set(current.map(item => item._id))
    return {
        items: [...current, ...items.filter(item => !ids.has(item._id))],
        nextCursor,
        hasMore: nextCursor !== null,
        loading: false,
        error: false
    }
}
