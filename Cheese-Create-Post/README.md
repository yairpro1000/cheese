# Cheese · Create post

This is a merge kit for the December 17 starter. Copy the contents of new/ into your project root. Use examples/ for comparison only, especially if you already have MediaUploader, a carousel or a custom StoryIndex.

## Connect your current code

1. Keep your existing uploadService.uploadMedia(file). It should return either Cloudinary's { secure_url, resource_type } or { url, type }. The modal selects files locally and uploads once on Share. Avoid mounting a second auto-uploading picker inside it. If your copy only has uploadImg, use the example upload service, install browser-image-compression and mediabunny, and set VITE_CLOUD_NAME and VITE_UPLOAD_PRESET in frontend-react/.env.local with an unsigned preset. Never include an API secret.
2. In backend/api/story/story.controller.js remove the old addStory function and replace it with this export. Keep the existing requireAuth middleware on POST /api/story.

    export { addStory } from './create-post.js'

3. In backend/api/story/story.service.js ensure add returns MongoDB's ID and _buildSort defaults to newest first. Keep existing custom filters.

    const { insertedId } = await collection.insertOne(story)
    return { ...story, _id: insertedId }

    if (!filterBy.sortField) return { _id: -1 }

4. In frontend-react/src/store/reducers/story.reducer.js change ADD_STORY to the following. The existing addStory action already calls save and dispatches the saved post.

    case ADD_STORY:
        return { ...state, stories: [action.story, ...state.stories.filter(s => s._id !== action.story._id)] }

5. In StoryIndex.jsx or the parent of your Create button, import CreatePostModal and add these hooks at the top level. Use your existing React and Redux imports.

    import { CreatePostModal } from '../cmps/CreatePostModal'

    const [creating, setCreating] = useState(false)
    const user = useSelector(state => state.userModule.user)

Use this JSX where you want Create. If using a sidebar, mount the dialog outside the clickable button.

    {user && <button onClick={() => setCreating(true)}>＋ Create</button>}
    {creating && user && <CreatePostModal user={user}
        onClose={() => setCreating(false)}
        onShared={() => setCreating(false)} />}

6. Keep your current feed carousel if it already renders story.media. Otherwise compare StoryPreview.jsx in examples. Run against the backend with VITE_LOCAL unset or false. Sign in with a MongoDB user. Guest posting is disabled.

## Check the result

Share a photo and a video in one post. Check their order, caption, author and audio. Confirm the new post appears first immediately and after refresh. Check MongoDB's story collection for one document with media, by, createdAt, likedBy and commentsCount. Comments stay in their own collection.

The modal allows 10 items and 2,200 caption characters. The API expects standard HTTPS res.cloudinary.com image/upload or video/upload URLs. A failed upload keeps the dialog open and reuses successful uploads on retry while the dialog stays open. Closing after a partial failure does not delete remote assets. A lost response after MongoDB commits could cause a duplicate on retry.

Verified on the starter with a Vite production build, a Chromium desktop and mobile viewport, temporary MongoDB, a simulated logged-in session and mocked Cloudinary. Tested a two-image post, second upload failure and retry, Redux feed update, reload, missing auth, and invalid media. Live Cloudinary and video transcoding remain unverified.
