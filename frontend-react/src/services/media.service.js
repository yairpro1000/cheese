import imageCompression from 'browser-image-compression'

export const mediaService = {
    compressMedia
}

async function compressMedia(file) {
    let compressedFile

    if (file.type.startsWith('image/')) {
        compressedFile = await _compressImage(file)
    } else if (file.type.startsWith('video/')) {
        compressedFile = await _compressVideo(file)
    } else {
        throw new Error('Unsupported file type')
    }

    return compressedFile.size < file.size
        ? compressedFile
        : file
}

async function _compressImage(file) {
    return imageCompression(file, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1350,
        initialQuality: 0.85,
        useWebWorker: true
    })
}

async function _compressVideo(file) {
    const {
        Input,
        Output,
        BlobSource,
        BufferTarget,
        Mp4OutputFormat,
        ALL_FORMATS,
        Conversion,
        Quality
    } = await import('mediabunny')
    const input = new Input({
        source: new BlobSource(file),
        formats: ALL_FORMATS
    })

    try {
        const track = await input.getPrimaryVideoTrack()
        if (!track) throw new Error('No video track found')

        const width = await track.getDisplayWidth()
        const height = await track.getDisplayHeight()

        const output = new Output({
            format: new Mp4OutputFormat(),
            target: new BufferTarget()
        })

        const conversion = await Conversion.init({
            input,
            output,
            tracks: 'primary',
            video: {
                ...(width >= height
                    ? { height: Math.min(height, 720) }
                    : { width: Math.min(width, 720) }),
                codec: 'avc',
                quality: new Quality('medium'),
                frameRate: 30
            }
        })

        if (!conversion.isValid || conversion.discardedTracks.length) {
            throw new Error('Video conversion unsupported')
        }

        await conversion.execute()

        const fileName = file.name.replace(/\.[^.]+$/, '') + '.mp4'

        return new File([output.target.buffer], fileName, {
            type: 'video/mp4'
        })
    } finally {
        input.dispose()
    }
}