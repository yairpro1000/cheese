#!/usr/bin/env node
'use strict'

/*
  Cheese | 100 fictitious users, 200 posts, no hand-written IDs.

  Put this file in backend/ (next to package.json). Node 20+ recommended.
  node cheese-seed.cjs                          # dry run, no DB connection
  node cheese-seed.cjs --json > cheese-preview.json # plain JSON, no IDs or secrets
  MONGO_DB=cheese node --env-file=.env cheese-seed.cjs --write

  For --write, set MONGO_URL (or MONGODB_URI) and the exact MONGO_DB from
  your backend config. If env-file isn't available, export those variables.
  Uses the backend's mongodb and bcrypt packages; bcryptjs also works.
  Defaults to collections user and story (override USER_COLLECTION / STORY_COLLECTION).
  Use only in a development/demo database. No deletes or collection drops.
  Rerunning refreshes seed-tagged rows; it does not touch untagged documents.
  Run one instance at a time. Your demo rows' edits can be replaced on reseed.

  Optional: put CHEESE_SEED_PASSWORD in your uncommitted .env before the FIRST
  write to enable demo logins (e.g. cheese_maya_rossi). Otherwise a random,
  unprinted password is used. Passwords are bcrypt-hashed in the starter's
  'password' field. This assumes your backend enables bcrypt verification.

  Top-level records get BSON ObjectIds from MongoDB. Embedded references use
  their real hex strings by default because Cheese's like/unlike uses string
  user IDs in Mongo. Set CHEESE_REF_TYPE=objectId only if your app uses BSON
  ObjectIds inside its embedded users and saved/liked post arrays.
*/

const { randomBytes } = require('node:crypto')

const USER_COUNT = 100
const STORY_COUNT = 200
const SEED = 'cheese-demo-v1'
const HOUR = 60 * 60 * 1000
const clipIds = ['v_px8m6ehj', 'v_pxc5jj9t', 'v_pxrssn5p']
const clipPosters = ['a30e3b24b6e8', '15f9550ba82a', '700278e6f723']

const firstNames = ['Maya', 'Leo', 'Nina', 'Eli', 'Sofia', 'Noa', 'Sam', 'Jules', 'Amir', 'Lina']
const lastNames = ['Rossi', 'Martin', 'Levi', 'Costa', 'Meier', 'Silva', 'Moreau', 'Cohen', 'Keller', 'Diaz']

// [Theme, image category, tags, captions, comment prompts]
const themes = [
  ['Lake days', 'nature', ['lake', 'weekend'], [
    'The lake looked like glass before anyone else woke up.',
    'Packed a towel and ended up staying until sunset.',
    'The long way home was the right one.',
    'Wind picked up right after this. Worth the cold swim.',
  ], ['Is that the path by the old boathouse?', 'How cold was the water?', 'This is making me miss summer.']],
  ['Kitchen experiments', 'food', ['homecooking', 'food'], [
    'Made focaccia for friends and kept the corner piece.',
    'The sauce finally worked on the third try.',
    'Lunch from whatever was left in the fridge.',
    'The lemon cake barely made it to the table.',
  ], ['Did you write the recipe down?', 'The last slice is mine next time.', 'How did you get it that golden?']],
  ['City walks', 'urban', ['citywalk', 'street'], [
    'Took a left instead of heading straight home.',
    'The city gets quiet for about five minutes after the rain.',
    'Same street as always, completely different light.',
    'A morning with no plans and very good coffee.',
  ], ['Which neighborhood is this?', 'Always love your rainy-day photos.', 'Adding this to my weekend walk.']],
  ['Outdoors', 'nature', ['hiking', 'outside'], [
    'Started before breakfast. Came back just in time for lunch.',
    'Clouds cleared long enough to see the ridge.',
    'The steep bit was shorter than it looked from below.',
    'Sat here until the wind made the decision for us.',
  ], ['Is the trail easy to follow?', 'Saving this for a clear Sunday.', 'Did you start from the station?']],
  ['Small rituals', 'people', ['everyday', 'slowmorning'], [
    'Today’s plan: one good coffee and no rushing.',
    'An hour with my phone on silent.',
    'A little better at making time for the things I like.',
    'Nowhere to be for once.',
  ], ['The best kind of morning.', 'Stealing this idea for tomorrow.', 'I needed this reminder today.']],
  ['In the studio', 'abstract', ['studio', 'making'], [
    'Kept the imperfect version. It had more character.',
    'The rough draft was my favorite part.',
    'A tiny experiment with color and a very messy desk.',
    'Swapped the palette at the last minute.',
  ], ['Love what you did with the light.', 'I want to see the earlier version too.', 'How long did this take?']],
  ['On the move', 'urban', ['travel', 'daytrip'], [
    'Missed one train and found a better view while waiting.',
    'One bag, a window seat, and an unreasonably early alarm.',
    'This stop wasn’t on the plan.',
    'The ride there was almost better than arriving.',
  ], ['Was that worth the detour?', 'Did you go for just the day?', 'Putting this on my list.']],
  ['Around the table', 'food', ['friends', 'dinner'], [
    'Started with snacks and somehow stayed for dinner.',
    'Dinner with people who all bring dessert.',
    'Nothing fancy except the olives.',
    'An extra chair turned into two extra chairs.',
  ], ['Tell me there were leftovers.', 'Next time I’m bringing dessert.', 'That looks like a very good night.']],
  ['Movement', 'people', ['movement', 'practice'], [
    'Showed up for twenty minutes and counted it.',
    'A quieter session than planned, which was exactly right.',
    'The last set felt easier than the first for once.',
    'Made it outside before I could talk myself out of it.',
  ], ['Twenty minutes counts.', 'What playlist was this?', 'You made me want to go out too.']],
  ['Light and color', 'abstract', ['color', 'photography'], [
    'The light was gone by the time I took the next frame.',
    'A few things that looked good together by accident.',
    'Tried not to straighten every line.',
    'The shadows were doing most of the work.',
  ], ['That light is so good.', 'The second angle is my favorite.', 'Did you shoot this in the morning?']],
]
const endings = ['', '', ' 📸', ' A good day to remember.', ' Keeping this one.']
const replies = [
  'Thank you! I’m glad you noticed.', 'I’ll send you the details.',
  'Yes! Much better in person, too.', 'Next time, come with us.',
  'Good question. I’ll put it in the caption next time.',
]
const followups = ['Deal!', 'Thanks! I’m saving this.', 'Please do 🙌', 'Already looking forward to it.']
const locations = [
  { lat: 46.0037, lng: 8.9511, name: 'Lugano, Switzerland' },
  { lat: 46.6058, lng: 7.9211, name: 'Wengen, Switzerland' },
  { lat: 45.9902, lng: 9.2572, name: 'Lake Como, Italy' },
  { lat: 46.5085, lng: 6.6315, name: 'Ouchy, Lausanne' },
]

function generateSeed(anchor = Date.now()) {
  // Deterministic pseudo-random generator for variety, not for passwords.
  let state = 621209
  const int = max => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state / 4294967296 * max)
  }
  const pick = list => list[int(list.length)]
  const profiles = Array.from({ length: USER_COUNT }, (_, i) => {
    const first = firstNames[i % firstNames.length]
    const last = lastNames[Math.floor(i / firstNames.length)]
    const fullname = first + ' ' + last
    const username = 'cheese_' + (first + '_' + last).toLowerCase()
    return {
      username, fullname,
      imgUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=' + encodeURIComponent(fullname),
      isAdmin: false,
    }
  })
  const mini = ({ username, fullname, imgUrl }) => ({ username, fullname, imgUrl })
  const minis = profiles.map(mini)
  function sampleUsers(count, excluded = []) {
    const seen = new Set(excluded.map(user => user.username))
    const selected = []
    while (selected.length < count) {
      const user = pick(minis)
      if (seen.has(user.username)) continue
      seen.add(user.username)
      selected.push(user)
    }
    return selected
  }

  const users = profiles.map((user, i) => ({
    ...user,
    following: sampleUsers(5 + int(15), [minis[i]]),
    followers: [],
    likedStoryIds: [],
    savedStoryIds: [],
  }))
  const usersByName = new Map(users.map(user => [user.username, user]))
  for (const user of users) {
    for (const followed of user.following) usersByName.get(followed.username).followers.push(mini(user))
  }

  const stories = Array.from({ length: STORY_COUNT }, (_, i) => {
    const by = minis[(i * 37) % USER_COUNT]
    const video = i % 11 === 0
    const [theme, category, tags, captions, prompts] = video ? themes[0] : themes[i % themes.length]
    const createdAt = anchor - (i + 1) * 12 * HOUR
    const commentAuthors = sampleUsers(i % 9 === 0 ? 0 : 1 + int(7), [by])
    const comments = commentAuthors.map((commentBy, j) => {
      const commentAt = createdAt + (j + 1) * HOUR
      const replyAt = commentAt + 20 * 60 * 1000
      const thread = (i + j) % 3 === 0 ? [{
        by, txt: pick(replies), createdAt: replyAt,
        likedBy: sampleUsers(int(4), [by]),
        replies: (i + j) % 12 === 0 ? [{
          by: commentBy, txt: pick(followups), createdAt: replyAt + 15 * 60 * 1000,
          likedBy: sampleUsers(int(3), [commentBy]), replies: [],
        }] : [],
      }] : []
      return {
        by: commentBy, txt: prompts[(j + int(prompts.length)) % prompts.length],
        createdAt: commentAt, likedBy: sampleUsers(int(9), [commentBy]), replies: thread,
      }
    })
    const media = Array.from({ length: i % 4 === 0 ? 2 + int(3) : 1 }, (_, j) => {
      if (j === 0 && video) {
        const clip = Math.floor(i / 11) % clipIds.length
        const id = clipIds[clip]
        return {
          type: 'video', url: 'https://lorem.media/video/id/' + id,
          posterUrl: 'https://lorem.media/cdn/video/' + id + '/poster-source.webp?v=' + clipPosters[clip],
        }
      }
      const dimensions = i % 8 === 1 ? '1000/750' : i % 8 === 2 ? '900/900' : '900/1125'
      return {
        type: 'image',
        url: 'https://lorem.media/photo/seed/cheese-' + category + '-' + i + '-' + j + '/' + dimensions,
      }
    })
    const story = {
      txt: pick(captions) + pick(endings), by, media,
      tags: [...tags], createdAt,
      likedBy: sampleUsers(i % 10 === 1 ? 0 : int(36), [by]),
      comments,
    }
    if (theme === 'Lake days' || theme === 'Outdoors' || theme === 'On the move') {
      story.loc = { ...locations[i % locations.length] }
    }
    return story
  })
  return { users, stories }
}

function seedKey(kind, i) {
  return SEED + ':' + kind + ':' + String(i + 1).padStart(3, '0')
}

async function loadBcrypt() {
  try { return (await import('bcrypt')).default }
  catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error
    return (await import('bcryptjs')).default
  }
}

async function seedMongo(db, { ObjectId, passwordHash, refType = 'string',
  userCollection = 'user', storyCollection = 'story' }) {
  if (userCollection === storyCollection) throw new Error('Use two different collections.')
  const userCol = db.collection(userCollection)
  const storyCol = db.collection(storyCollection)
  const anchorRecord = await storyCol.findOne({ _cheeseSeedKey: seedKey('story', 0) })
  const anchor = Number.isFinite(anchorRecord?.createdAt) ? anchorRecord.createdAt + 12 * HOUR : Date.now()
  const { users, stories } = generateSeed(anchor)
  const userKeys = users.map((_, i) => seedKey('user', i))
  const storyKeys = stories.map((_, i) => seedKey('story', i))
  const names = users.map(user => user.username)
  const oldUsers = await userCol.find({
    $or: [{ username: { $in: names } }, { _cheeseSeedKey: { $in: userKeys } }],
  }, { projection: { username: 1, _cheeseSeedKey: 1 } }).toArray()
  const keyByName = new Map(names.map((name, i) => [name, userKeys[i]]))
  for (const user of oldUsers) {
    if (keyByName.has(user.username) && user._cheeseSeedKey !== keyByName.get(user.username)) {
      throw new Error('Unrelated account already uses ' + user.username + '. No seed writes were made.')
    }
  }

  // 1. Upsert user profiles first, with NO top-level _id. Read the IDs back.
  await userCol.bulkWrite(users.map(({ following, followers, likedStoryIds, savedStoryIds, ...profile }, i) => ({
    updateOne: {
      filter: { _cheeseSeedKey: userKeys[i] },
      update: {
        $set: profile,
        $setOnInsert: { password: passwordHash, following: [], followers: [], likedStoryIds: [], savedStoryIds: [] },
      },
      upsert: true,
    },
  })))
  const realUsers = await readSeeded(userCol, userKeys)
  const idsByName = new Map(users.map((u, i) => [u.username, realUsers.get(userKeys[i])._id]))
  const ref = id => refType === 'objectId' ? id : id.toString()
  function withUserId(user) {
    const id = idsByName.get(user.username)
    if (!id) throw new Error('Missing seeded user: ' + user.username)
    return { _id: ref(id), ...user }
  }

  // 2. Write stories with ID-backed mini-users. Embedded comments are not
  // documents of their own; generate their 'id' here in the sample's style.
  const oldStories = await storyCol.find({ _cheeseSeedKey: { $in: storyKeys } },
    { projection: { _cheeseSeedKey: 1, comments: 1 } }).toArray()
  const oldStoryByKey = new Map(oldStories.map(s => [s._cheeseSeedKey, s]))
  function withCommentIds(comments, previous = []) {
    return comments.map((comment, i) => ({
      ...comment,
      id: previous[i]?.id ?? new ObjectId().toHexString(),
      by: withUserId(comment.by),
      likedBy: comment.likedBy.map(withUserId),
      replies: withCommentIds(comment.replies, previous[i]?.replies),
    }))
  }
  // Insert oldest first so the sample's {_id: -1} sort also starts with new posts.
  await storyCol.bulkWrite(stories.map((story, i) => ({
    updateOne: {
      filter: { _cheeseSeedKey: storyKeys[i] },
      update: { $set: {
        ...story, by: withUserId(story.by), likedBy: story.likedBy.map(withUserId),
        comments: withCommentIds(story.comments, oldStoryByKey.get(storyKeys[i])?.comments),
      } },
      upsert: true,
    },
  })).reverse())
  const realStories = await readSeeded(storyCol, storyKeys)

  // 3. Now both sets of IDs exist: fill the user-side relationship arrays.
  // Cheese's story.likedBy is the live source of truth. likedStoryIds here is
  // just its initial seed snapshot, as requested in the reference schema.
  const likedByName = new Map(names.map(name => [name, []]))
  stories.forEach((story, i) => {
    const storyId = ref(realStories.get(storyKeys[i])._id)
    story.likedBy.forEach(user => likedByName.get(user.username).push(storyId))
  })
  await userCol.bulkWrite(users.map((user, i) => {
    const saved = new Set()
    for (let j = 0; j < i % 8; j++) {
      const n = (i * 13 + j * 23 + 7) % STORY_COUNT
      saved.add(ref(realStories.get(storyKeys[stories[n].by.username === user.username ? (n + 1) % STORY_COUNT : n])._id))
    }
    return { updateOne: {
      filter: { _id: idsByName.get(user.username), _cheeseSeedKey: userKeys[i] },
      update: { $set: {
        following: user.following.map(withUserId), followers: user.followers.map(withUserId),
        likedStoryIds: likedByName.get(user.username), savedStoryIds: [...saved],
      } },
    } }
  }))
  return { users: realUsers.size, stories: realStories.size }
}

async function readSeeded(collection, keys) {
  const docs = await collection.find({ _cheeseSeedKey: { $in: keys } },
    { projection: { _id: 1, _cheeseSeedKey: 1 } }).toArray()
  const byKey = new Map(docs.map(doc => [doc._cheeseSeedKey, doc]))
  if (docs.length !== keys.length || byKey.size !== keys.length) {
    throw new Error('Expected ' + keys.length + ' unique seeded rows in ' + collection.collectionName)
  }
  return byKey
}

function summarize({ users, stories }) {
  function tally(nodes) {
    let count = 0, likes = 0
    for (const node of nodes) {
      const child = tally(node.replies)
      count += 1 + child.count
      likes += node.likedBy.length + child.likes
    }
    return { count, likes }
  }
  const root = stories.flatMap(story => story.comments)
  const totals = tally(root)
  return {
    users: users.length, stories: stories.length,
    videoPosts: stories.filter(s => s.media.some(m => m.type === 'video')).length,
    postLikes: stories.reduce((sum, s) => sum + s.likedBy.length, 0),
    comments: root.length, replies: totals.count - root.length, commentAndReplyLikes: totals.likes,
  }
}

async function main(args) {
  const mode = args[0]
  if (args.length > 1 || (mode && !['--write', '--json', '--help', '--dry-run'].includes(mode))) {
    throw new Error('Usage: node cheese-seed.cjs [--dry-run | --json | --write | --help]')
  }
  if (mode === '--help') {
    console.log('Dry run: node cheese-seed.cjs\nJSON preview: node cheese-seed.cjs --json\nWrite: MONGO_DB=cheese node --env-file=.env cheese-seed.cjs --write')
    return
  }
  if (mode !== '--write') {
    const data = generateSeed()
    console.log(JSON.stringify(mode === '--json' ? data : summarize(data), null, 2))
    return
  }

  const uri = process.env.MONGO_URL || process.env.MONGODB_URI
  const dbName = process.env.MONGO_DB
  if (!uri || !dbName || /^(admin|local|config)$/i.test(dbName)) {
    throw new Error('Set MONGO_URL and MONGO_DB to your Cheese demo database before --write.')
  }
  const refType = process.env.CHEESE_REF_TYPE || 'string'
  if (!['string', 'objectId'].includes(refType)) throw new Error('CHEESE_REF_TYPE must be string or objectId.')

  const { MongoClient, ObjectId } = await import('mongodb')
  const bcrypt = await loadBcrypt()
  const demoPassword = process.env.CHEESE_SEED_PASSWORD || randomBytes(24).toString('base64url')
  if (Buffer.byteLength(demoPassword, 'utf8') > 72 || demoPassword.length < 12) {
    throw new Error('Use a demo password of at least 12 characters and no more than 72 UTF-8 bytes.')
  }
  const passwordHash = await bcrypt.hash(demoPassword, 10)
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
  try {
    await client.connect()
    const counts = await seedMongo(client.db(dbName), {
      ObjectId, passwordHash, refType,
      userCollection: process.env.USER_COLLECTION || 'user',
      storyCollection: process.env.STORY_COLLECTION || 'story',
    })
    console.log('Seeded ' + counts.users + ' users and ' + counts.stories + ' stories in ' + dbName + '.')
  } finally {
    await client.close()
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => {
    // Do not print the connection URI even if an error message includes it.
    const message = String(error.message).replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[MongoDB URI hidden]')
    console.error('Cheese seed failed: ' + message)
    process.exitCode = 1
  })
}
module.exports = { generateSeed, seedMongo, summarize }
