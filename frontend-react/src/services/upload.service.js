import { mediaService } from "./media.service"

export const uploadService = {
	uploadMedia,
}

async function uploadMedia(file) {
	const CLOUD_NAME = 'akbluv5v'
	const UPLOAD_PRESET = 'cheese_preset'
	const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`

	const compressedFile = await mediaService.compressMedia(file)

	const formData = new FormData()

	formData.append('file', compressedFile)
	formData.append('upload_preset', UPLOAD_PRESET)

	try {
		const res = await fetch(UPLOAD_URL, {
			method: 'POST',
			body: formData
		})

		const mediaData = await res.json()

		if (!res.ok) throw new Error(mediaData.error.message)

		return {
			type: mediaData.resource_type,
			url: mediaData.secure_url,
			publicId: mediaData.public_id,
			width: mediaData.width,
			height: mediaData.height,
			...(mediaData.resource_type === 'video' && {
				duration: mediaData.duration
			})
		}
	} catch (err) {
		console.error('Cannot upload media', err)
		throw err
	}
}