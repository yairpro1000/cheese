import { commentService as remote } from './comment.service.remote'

export const commentService = remote

if (import.meta.env.DEV) window.commentService = commentService