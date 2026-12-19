import { httpService } from '../http.service'

const STORAGE_KEY_LOGGEDIN_USER = 'loggedinUser'

export const userService = {
	login,
	logout,
	signup,
	getUsers,
	getById,
	remove,
	update,
    editProfile, setFollowing, setSaved,
    getLoggedinUser,
    saveLoggedinUser,
}

function editProfile(id, fields) {
    return httpService.put('user/' + id, fields)
}

function setFollowing(id, follow) {
    return httpService[follow ? 'put' : 'delete']('user/' + id + '/follow')
}

function setSaved(id, save) {
    return httpService[save ? 'put' : 'delete']('user/saved/' + id)
}

function getUsers() {
	return httpService.get(`user`)
}

async function getById(userId) {
	const user = await httpService.get(`user/${userId}`)
	return user
}

function remove(userId) {
	return httpService.delete(`user/${userId}`)
}

async function update({ _id, score }) {
	const user = await httpService.put(`user/${_id}`, { _id, score })

	// When admin updates other user's details, do not update loggedinUser
    const loggedinUser = getLoggedinUser() // Might not work because its defined in the main service???
    if (loggedinUser._id === user._id) saveLoggedinUser(user)

	return user
}

async function login(userCred) {
	const user = await httpService.post('auth/login', userCred)
	if (user) return saveLoggedinUser(user)
}

async function signup(credentials) {
    const user = await httpService.post('auth/signup', credentials)
    return saveLoggedinUser(user)
}

async function logout() {
    await httpService.post('auth/logout')
    sessionStorage.removeItem(STORAGE_KEY_LOGGEDIN_USER)
}

function getLoggedinUser() {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY_LOGGEDIN_USER))
}

function saveLoggedinUser({ _id, username, following, savedStoryIds, fullname, imgUrl, score, isAdmin }) {
    const user = { _id, username, following, savedStoryIds, fullname, imgUrl, score, isAdmin }
    sessionStorage.setItem(STORAGE_KEY_LOGGEDIN_USER, JSON.stringify(user))
    return user
}
