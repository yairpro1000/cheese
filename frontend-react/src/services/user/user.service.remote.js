import { httpService } from '../http.service'

const STORAGE_KEY_LOGGEDIN_USER = 'loggedinUser'

export const userService = {
	login,
	logout,
	signup,
	getById,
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

async function getById(userId) {
	const user = await httpService.get(`user/${userId}`)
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
