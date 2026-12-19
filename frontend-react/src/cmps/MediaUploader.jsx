import { useState } from 'react'
import { uploadService } from '../services/upload.service'

export function MediaUploader({
    onUploaded,
    accept = 'image/*,video/*',
    multiple = true
}) {
    const [isUploading, setIsUploading] = useState(false)
    const [error, setError] = useState('')

    async function onUploadMedia(ev) {
        const files = Array.from(ev.target.files)
        if (!files.length) return

        try {
            setIsUploading(true)
            setError('')

            const media = await Promise.all(
                files.map(file => uploadService.uploadMedia(file))
            )

            onUploaded?.(media)
        } catch (err) {
            console.error('Cannot upload media', err)
            setError('Failed to upload media')
        } finally {
            setIsUploading(false)
            ev.target.value = ''
        }
    }

    return (
        <div className="media-uploader">
            <label>
                {isUploading ? 'Uploading...' : 'Select from computer'}

                <input
                    type="file"
                    accept={accept}
                    multiple={multiple}
                    onChange={onUploadMedia}
                    disabled={isUploading}
                    hidden
                />
            </label>

            {error && <p role="alert">{error}</p>}
        </div>
    )
}