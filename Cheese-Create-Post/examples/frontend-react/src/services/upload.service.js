import imageCompression from 'browser-image-compression'

export const uploadService = { uploadImg, uploadMedia }

function uploadImg(ev) {
    return uploadMedia(ev.target.files[0])
}

async function uploadMedia(file) {
    const { VITE_CLOUD_NAME: cloud, VITE_UPLOAD_PRESET: preset } = import.meta.env
    if (!cloud || !preset) throw Error('Missing Cloudinary configuration')
    const compressed = file.type.startsWith('video/')
        ? await compressVideo(file)
        : await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1350, initialQuality: 0.85 })
    const body = new FormData()
    body.append('file', compressed.size < file.size ? compressed : file)
    body.append('upload_preset', preset)
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, { method: 'POST', body })
    if (!res.ok) throw Error('Upload failed')
    return res.json()
}

async function compressVideo(file) {
    const { Input, BlobSource, ALL_FORMATS, Output, Mp4OutputFormat, BufferTarget, Conversion, Quality } =
        await import('mediabunny')
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
    try {
        const track = await input.getPrimaryVideoTrack()
        if (!track) throw Error('Missing video track')
        const width = await track.getDisplayWidth()
        const height = await track.getDisplayHeight()
        const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() })
        const conversion = await Conversion.init({
            input, output, tracks: 'primary',
            video: {
                ...(width >= height ? { height: Math.min(720, height) } : { width: Math.min(720, width) }),
                codec: 'avc', quality: new Quality('medium'), frameRate: 30
            }
        })
        if (!conversion.isValid || conversion.discardedTracks.length) throw Error('Unsupported video')
        await conversion.execute()
        return new File([output.target.buffer], file.name.replace(/\.[^.]+$/, '') + '.mp4', { type: 'video/mp4' })
    } finally {
        input.dispose()
    }
}
