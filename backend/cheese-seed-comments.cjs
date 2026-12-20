#!/usr/bin/env node
'use strict'

/*
  Cheese | 100 regular users, 3 demo profiles, 50 posts, and separate comments and replies.

  Put this file in backend/ (next to package.json). Node 20+ recommended.
  node cheese-seed-comments.cjs                          # dry run, no DB connection
  node cheese-seed-comments.cjs --json > cheese-preview.json # plain JSON, no IDs or secrets
  node --env-file=.env cheese-seed-comments.cjs --write

  --write --reuse-demo opts the matching Mia Blake, Ben Fox and Zoe Park demo
  accounts into seed management, keeping IDs and passwords and refreshing
  profiles, follows, likes and saves. Never combine it with --truncate.

  For --write, set MONGO_URL (or MONGODB_URI) and the exact MONGO_DB from
  your backend config. If env-file isn't available, export those variables.
  Uses the backend's mongodb and bcrypt packages; bcryptjs also works.
  Defaults to user, story, and comment. Override with USER_COLLECTION,
  STORY_COLLECTION, and COMMENT_COLLECTION if needed.
  Use only in a demo database with the app stopped and one seeder at a time.
  By default, --write refreshes only seed-tagged rows. It does not remove
  older rows beyond the first 50. Use a fresh demo DB or --write --truncate
  to replace an earlier 200-story dataset.
  --write --truncate first deletes ALL documents in the three configured
  collections, including untagged data. Indexes survive. There is no rollback.
  The legacy checks below apply only to writes without --truncate.
  If you ran the previous seed: generated embedded threads are replaced by
  comment documents without changing the user or story IDs. If legacy
  threads were edited, the script stops before writing rather than remove
  those edits. In that case use a fresh demo DB or migrate the edits separately.

  --json uses zero-based storyIndex and parentCommentIndex for preview
  references. The saved documents use BSON storyId and parentCommentId instead.
  A reply points to a root comment, even when its text mentions another reply.
  Story commentsCount includes both roots and replies.

  Optional: put CHEESE_SEED_PASSWORD in your uncommitted .env before the FIRST
  write to set the stored password for demo users. Otherwise a random,
  unprinted password is used. Passwords are bcrypt-hashed in the starter's
  'password' field. Login verifies the stored bcrypt hash.

  Top-level records get BSON ObjectIds from MongoDB. Embedded references use
  their real hex strings by default because Cheese's like/unlike uses string
  user IDs in Mongo. Set CHEESE_REF_TYPE=objectId only if your app uses BSON
  ObjectIds inside its embedded users and saved/liked post arrays.
*/

const { randomBytes } = require('node:crypto')
const { isDeepStrictEqual } = require('node:util')

const USER_COUNT = 100
const STORY_COUNT = 50
const SEED = 'cheese-demo-v1'
const HOUR = 60 * 60 * 1000
// Served by Vite from frontend-react/public/seed/videos (see credits.txt).
// Zero-based feed positions. Open with action, then space clips farther apart.
const clips = new Map([
  [0, ['swings', 'Kettlebell practice out on the track.']],
  [3, ['interview', 'A few words from the trainer behind the workouts.']],
  [6, ['yoga', 'A little time on the mat with the whole group.']],
  [11, ['trainer', 'A look inside a personal training session.']],
  [19, ['warmup', 'Before the first set, a quick chat about warming up.']],
  [26, ['circuit', 'The last few seconds of the medicine ball round.']],
  [33, ['partners', 'On finding people who keep you showing up.']],
  [44, ['raises', 'Counting down the last few hanging knee raises.']],
])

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
// Fixed Pexels IDs keep the subject predictable across reseeds.
const gymPhotos = [
  1552242, 3757376, 841130, 1954524, 416809, 3837757, 416778, 1229356, 3253501,
  2261482, 3768916, 949129, 260352, 416717, 1552252, 4327024, 2261477, 949126,
]
const peoplePhotos = [
  1438072, 935985, 2379004, 1267697, 774909, 1205033, 1681010, 3184291, 1181686,
  1043474, 733872, 3184423, 220453, 415829, 1239291, 614810, 1138903,
]
const gymTheme = ['Gym', 'gym', ['gym', 'training'], [
  'Almost skipped today. Glad I packed my bag last night.',
  'The playlist did most of the work today.',
  'Back at the gym after a week off. Taking it slow.',
  'The best part of my morning starts here.',
  'Same gym, new routine. Let’s see how it goes.',
  'Finally found a time when I can get a workout in before work.',
], ['What was on the playlist?', 'Save me a spot next time!', 'How was the session?']]
const peopleTheme = ['People', 'people', ['people', 'portraits'], [
  'A few faces from my camera roll.',
  'Still learning how to get people to relax in front of the camera.',
  'My favorite part of taking portraits is the conversation in between.',
  'Finally getting around to editing these.',
  'Trying to catch the moment right before someone poses.',
  'I keep coming back to this light.',
], ['Love the framing here.', 'What lens did you use?', 'Can we do a shoot together soon?']]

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

const demos = [
  {
    username: 'mia_demo', fullname: 'Mia Blake', category: 'Personal trainer', isVerified: true,
    bio: 'Strength sessions in Zürich 🏋️‍♀️\nCoffee first, always.', website: 'https://example.com/mia',
    posts: [0, 2, 3, 5, 8, 11, 15, 18, 19, 21, 28, 33, 35, 41, 48],
  },
  {
    username: 'ben_demo', fullname: 'Ben Fox', category: 'Photographer', isVerified: true,
    bio: 'Faces, city walks and light. 📷\nBased in Basel.', website: 'https://example.com/ben',
    posts: [1, 4, 9, 12, 14, 17, 24, 25, 26, 32, 37, 39],
  },
  {
    username: 'zoe_demo', fullname: 'Zoe Park', category: 'Outdoor creator', isVerified: false,
    bio: 'Trail days, yoga mats and cold lakes. 🏔️', website: 'https://example.com/zoe',
    posts: [6, 10, 13, 16, 20, 23, 30, 43, 44],
  },
]

// Apply after generation so adding authors does not change the v1 comment keys.
function addProfiles(users, stories, mini) {
  const interests = [
    ['Photographer', 'Street portraits and evening light 📷'],
    ['Food creator', 'Home cooking and long Sunday lunches.'],
    ['Travel writer', 'Collecting train tickets and lake views.'],
    ['Athlete', 'Early runs and late breakfasts.'],
    ['Artist', 'Color studies and studio notes.'],
  ]
  users.forEach((user, i) => {
    const [category, bio] = interests[i % interests.length]
    Object.assign(user, { category, bio, website: '', isVerified: false })
  })
  const featured = demos.map(({ posts, ...profile }) => ({
    ...profile, imgUrl: 'https://i.pravatar.cc/150?u=' + profile.username,
    isAdmin: false, following: [], followers: [], likedStoryIds: [], savedStoryIds: [],
  }))
  function follow(a, b) {
    a.following.push(mini(b))
    b.followers.push(mini(a))
  }
  featured.forEach((user, i) => {
    for (const other of featured) if (other !== user) follow(user, other)
    for (const other of users.slice(i * 12, i * 12 + 12)) follow(user, other)
    for (const other of users.slice(i * 9, i * 9 + 28 + i * 7)) follow(other, user)
  })
  users.push(...featured)
  stories.forEach((story, i) => {
    const index = demos.findIndex(demo => demo.posts.includes(i))
    story.isPinned = index >= 0 && demos[index].posts[0] === i
    story.isReel = story.media[0].type === 'video'
    story.taggedUsers = []
    if (index < 0) return
    story.by = mini(featured[index])
    for (const root of story.comments) {
      for (const reply of root.replies) reply.by = story.by
    }
    if (demos[index].posts.indexOf(i) % 3 === 0) {
      story.taggedUsers.push(mini(featured[(index + 1) % featured.length]))
    }
  })
}

function generateDraft(anchor = Date.now(), legacy = false) {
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
    const username = (first + '_' + last).toLowerCase()
    return {
      username, fullname,
      imgUrl: 'https://i.pravatar.cc/150?u=' + encodeURIComponent(username),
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

  const photoIndex = { gym: 0, people: 0 }
  const stories = Array.from({ length: STORY_COUNT }, (_, i) => {
    const by = minis[(i * 37) % USER_COUNT]
    const clip = legacy ? null : clips.get(i)
    const slot = i % themes.length
    let selected = legacy && i % 11 === 0 ? themes[0] : themes[slot]
    // Keep the original prompts when checking for edits to old embedded threads.
    if (!legacy && !clip) {
      // Alternate which carousel slots rotate out so every other theme stays in the feed.
      const cycle = i % 20
      if (slot === 8 || cycle === 1 || cycle === 15) selected = gymTheme
      if (slot === 4 || cycle === 9 || cycle === 17) selected = peopleTheme
      // Lead with faces and training instead of generic placeholder photos.
      if (i === 1) selected = peopleTheme
      if (i === 2 || i === 5) selected = gymTheme
    }
    if (clip) selected = ['Training', 'gym', ['fitness', clip[0]], [clip[1]],
      ['Saving this for my next session.', 'Can we try this together?', 'Love seeing how other people train.']]
    const [theme, category, tags, captions, prompts] = selected
    const photos = category === 'gym' ? gymPhotos : selected === peopleTheme ? peoplePhotos : null
    const cover = photos && (!clip || i % 2) ? photoIndex[category]++ : 0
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
    // Preserve the v1 random sequence so existing comment keys still map to the same threads.
    if (i % 4 === 0) int(3)
    const media = Array.from({ length: i % 2 === 1 ? 5 : 1 }, (_, j) => {
      if (j === 0 && clip) {
        const path = '/seed/videos/' + clip[0]
        return { type: 'video', url: path + '.mp4', posterUrl: path + '.jpg' }
      }
      if (photos) {
        // Rotate covers and vary the remaining slides on each pass through the pool.
        const step = 1 + Math.floor(cover / photos.length)
        const id = photos[(cover + j * step) % photos.length]
        return { type: 'image', url: 'https://images.pexels.com/photos/' + id +
          '/pexels-photo-' + id + '.jpeg?auto=compress&fit=crop&w=900&h=1200' }
      }
      return {
        type: 'image',
        url: 'https://lorem.media/photo/seed/cheese-' + category + '-' + i + '-' + j + '/900/1200?category=' + category,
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
  if (!legacy) addProfiles(users, stories, mini)
  return { users, stories }
}

function normalizeDraft({ users, stories }) {
  const comments = []
  const cleanStories = stories.map(({ comments: roots, ...story }, storyIndex) => {
    const before = comments.length
    for (const { replies: replyNodes, ...root } of roots) {
      const parentCommentIndex = comments.length
      comments.push({ ...root, storyIndex, parentCommentIndex: null })
      for (const { replies: followupNodes, ...reply } of replyNodes) {
        comments.push({
          ...reply, txt: '@' + root.by.username + ' ' + reply.txt, storyIndex, parentCommentIndex,
        })
        for (const { replies: _, ...followup } of followupNodes) {
          comments.push({
            ...followup, txt: '@' + reply.by.username + ' ' + followup.txt, storyIndex, parentCommentIndex,
          })
        }
      }
    }
    return { ...story, commentsCount: comments.length - before }
  })
  return { users, stories: cleanStories, comments }
}

function generateSeed(anchor = Date.now()) {
  return normalizeDraft(generateDraft(anchor))
}

// Ignore only the IDs the previous script added. Any other legacy change
// blocks automatic replacement so edited comments cannot be lost.
function legacyThreadSnapshot(nodes, original = false) {
  function snapshotUser(user) {
    const profile = stripMiniId(user)
    if (!original || !profile) return profile
    // Embedded threads predate the username and avatar changes.
    return { ...profile, username: 'cheese_' + profile.username,
      imgUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=' + encodeURIComponent(profile.fullname) }
  }

  if (!Array.isArray(nodes)) return nodes
  return nodes.map(({ id, by, likedBy, replies, ...rest }) => ({
    ...rest,
    by: snapshotUser(by),
    likedBy: Array.isArray(likedBy) ? likedBy.map(snapshotUser) : likedBy,
    replies: legacyThreadSnapshot(replies, original),
  }))
}

function stripMiniId(mini) {
  if (!mini) return mini
  const { _id, ...profile } = mini
  return profile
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

async function seedMongo(db, { passwordHash, refType = 'string', truncate = false, reuseDemo = false,
  userCollection = 'user', storyCollection = 'story', commentCollection = 'comment' }) {
  if (new Set([userCollection, storyCollection, commentCollection]).size !== 3) {
    throw new Error('Use three different collections.')
  }
  const userCol = db.collection(userCollection)
  const storyCol = db.collection(storyCollection)
  const commentCol = db.collection(commentCollection)
  const collections = { dbName: db.databaseName, userCollection, storyCollection, commentCollection, refType, truncate, reuseDemo }
  console.error(JSON.stringify({ event: 'seed.preflight.check', ...collections }))
  if (truncate && reuseDemo) throw new Error('Cannot truncate while reusing demo accounts.')
  if (truncate) {
    for (const col of [commentCol, storyCol, userCol]) {
      const target = { dbName: db.databaseName, collection: col.collectionName }
      console.error(JSON.stringify({ event: 'seed.truncate.start', ...target }))
      try {
        const { deletedCount } = await col.deleteMany({})
        console.error(JSON.stringify({ event: 'seed.truncate.done', ...target, deletedCount }))
      } catch (error) {
        console.error(JSON.stringify({ event: 'seed.truncate.failed', ...target, reason: safeMessage(error) }))
        throw error
      }
    }
  }
  const anchorRecord = await storyCol.findOne({ _cheeseSeedKey: seedKey('story', 0) })
  const anchor = Number.isFinite(anchorRecord?.createdAt) ? anchorRecord.createdAt + 12 * HOUR : Date.now()
  const draft = generateDraft(anchor)
  const { users, stories, comments } = normalizeDraft(draft)
  const userKeys = users.map((_, i) => seedKey('user', i))
  const storyKeys = stories.map((_, i) => seedKey('story', i))
  const names = users.map(user => user.username)
  const oldUsers = await userCol.find({
    $or: [{ username: { $in: names } }, { _cheeseSeedKey: { $in: userKeys } }],
  }, { projection: { username: 1, fullname: 1, isAdmin: 1, _cheeseSeedKey: 1 } }).toArray()
  const keyByName = new Map(names.map((name, i) => [name, userKeys[i]]))
  const adopted = new Map()
  for (const user of oldUsers) {
    if (keyByName.has(user.username) && user._cheeseSeedKey !== keyByName.get(user.username)) {
      const demo = demos.find(d => d.username === user.username && d.fullname === user.fullname)
      const canAdopt = reuseDemo && !!demo && user.isAdmin === false && !user._cheeseSeedKey
      console.error(JSON.stringify({ event: 'seed.demo.match', username: user.username, reuseDemo, canAdopt }))
      if (canAdopt && !adopted.has(user.username) && !oldUsers.some(u => u._cheeseSeedKey === keyByName.get(user.username))) {
        adopted.set(user.username, user._id)
        continue
      }
      throw new Error('Unrelated account already uses ' + user.username + '. No seed writes were made.')
    }
  }

  const storyIndexByKey = new Map(storyKeys.map((key, i) => [key, i]))
  const legacyStories = await storyCol.find({
    _cheeseSeedKey: { $in: storyKeys }, comments: { $exists: true },
  }, { projection: { _cheeseSeedKey: 1, comments: 1 } }).toArray()
  const legacyDraft = legacyStories.length ? generateDraft(anchor, true) : null
  for (const { _id, _cheeseSeedKey, comments: embedded } of legacyStories) {
    const original = legacyDraft.stories[storyIndexByKey.get(_cheeseSeedKey)].comments
    if (!isDeepStrictEqual(legacyThreadSnapshot(embedded), legacyThreadSnapshot(original, true))) {
      throw new Error('Legacy embedded comments on story ' + _id +
        ' differ from the old seed. No writes made. Use a fresh demo database or migrate those edits separately.')
    }
  }

  console.error(JSON.stringify({ event: 'seed.preflight.passed', existingUsers: oldUsers.length,
    legacyStories: legacyStories.length, reuseAnchor: Number.isFinite(anchorRecord?.createdAt) }))

  // 1. Upsert user profiles first, with NO top-level _id. Read the IDs back.
  await userCol.bulkWrite(users.map(({ following, followers, likedStoryIds, savedStoryIds, ...profile }, i) => ({
    updateOne: {
      filter: adopted.has(profile.username)
        ? { _id: adopted.get(profile.username), username: profile.username, isAdmin: false, _cheeseSeedKey: { $exists: false } }
        : { _cheeseSeedKey: userKeys[i] },
      update: {
        $set: { ...profile, _cheeseSeedKey: userKeys[i] },
        $setOnInsert: { password: passwordHash, following: [], followers: [], likedStoryIds: [], savedStoryIds: [] },
      },
      upsert: !adopted.has(profile.username),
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

  function likeUser(user) {
    const { _id, fullname, imgUrl } = withUserId(user)
    return { _id, fullname, imgUrl }
  }

  // 2. Save stories first so each comment can reference a real story ID.
  // Insert oldest first so the feed’s descending _id order matches the preview.
  await storyCol.bulkWrite(stories.map(({ commentsCount, ...story }, i) => ({
    updateOne: {
      filter: { _cheeseSeedKey: storyKeys[i] },
      update: {
        $set: { ...story, by: withUserId(story.by), taggedUsers: story.taggedUsers.map(withUserId), likedBy: story.likedBy.map(likeUser) },
        $setOnInsert: { commentsCount: 0 },
      },
      upsert: true,
    },
  })).reverse())
  const realStories = await readSeeded(storyCol, storyKeys)
  const storyIds = storyKeys.map(key => realStories.get(key)._id)

  // 3. Put roots and replies in the same collection. Read the root IDs
  // before inserting replies so every parentCommentId is a real ObjectId.
  const commentKeys = comments.map((_, i) => seedKey('comment', i))
  function commentWrite({ storyIndex, parentCommentIndex, by, likedBy, ...comment }, i, roots) {
    const parentCommentId = parentCommentIndex === null
      ? null : roots.get(commentKeys[parentCommentIndex])._id
    return { updateOne: {
      filter: { _cheeseSeedKey: commentKeys[i] },
      update: { $set: {
        ...comment, storyId: storyIds[storyIndex], parentCommentId,
        by: withUserId(by), likedBy: likedBy.map(likeUser),
      } },
      upsert: true,
    } }
  }
  const rootWrites = []
  const rootKeys = []
  for (const [i, comment] of comments.entries()) {
    if (comment.parentCommentIndex !== null) continue
    rootKeys.push(commentKeys[i])
    rootWrites.push(commentWrite(comment, i))
  }
  await commentCol.bulkWrite(rootWrites)
  const roots = await readSeeded(commentCol, rootKeys)
  const replyWrites = comments.flatMap((comment, i) =>
    comment.parentCommentIndex === null ? [] : [commentWrite(comment, i, roots)])
  await commentCol.bulkWrite(replyWrites)
  const realComments = await readSeeded(commentCol, commentKeys)

  // 4. Count all comments on these stories, including replies and any
  // comments added in the app. Remove only the verified legacy seed arrays.
  const counts = await commentCol.aggregate([
    { $match: { storyId: { $in: storyIds } } },
    { $group: { _id: '$storyId', count: { $sum: 1 } } },
  ]).toArray()
  const countByStoryId = new Map(counts.map(({ _id, count }) => [_id.toString(), count]))
  await storyCol.bulkWrite(storyIds.map((_id, i) => ({
    updateOne: {
      filter: { _id, _cheeseSeedKey: storyKeys[i] },
      update: { $set: { commentsCount: countByStoryId.get(_id.toString()) ?? 0 }, $unset: { comments: '' } },
    },
  })))

  // 5. All IDs exist: fill the user-side relationship arrays.
  // story.likedBy remains the live source of truth for likes.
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
  return { users: realUsers.size, stories: realStories.size, comments: realComments.size }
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

function summarize({ users, stories, comments }) {
  const roots = comments.filter(c => c.parentCommentIndex === null).length
  return {
    users: users.length, stories: stories.length,
    videoPosts: stories.filter(s => s.media.some(m => m.type === 'video')).length,
    postLikes: stories.reduce((sum, s) => sum + s.likedBy.length, 0),
    comments: roots, replies: comments.length - roots,
    commentAndReplyLikes: comments.reduce((sum, c) => sum + c.likedBy.length, 0),
  }
}

async function main(args) {
  const reuseDemo = args.includes('--reuse-demo')
  if (reuseDemo) {
    if (args.length !== 2 || !args.includes('--write')) throw new Error('--reuse-demo requires --write alone.')
    args = ['--write']
  }
  const truncate = args.includes('--truncate')
  const mode = args.find(arg => arg !== '--truncate')
  if (truncate && (mode !== '--write' || args.length !== 2 || new Set(args).size !== 2)) {
    throw new Error('--truncate requires --write and cannot be combined with other modes.')
  }
  if (!truncate && (args.length > 1 || (mode && !['--write', '--json', '--help', '--dry-run'].includes(mode)))) {
    throw new Error('Usage: node cheese-seed-comments.cjs [--dry-run | --json | --write [--truncate] | --help]')
  }
  if (mode === '--help') {
    console.log('Dry run: node cheese-seed-comments.cjs\nJSON preview: node cheese-seed-comments.cjs --json\nWrite: node --env-file=.env cheese-seed-comments.cjs --write')
    console.log('Use --write --reuse-demo to refresh the three existing demo profiles without replacing passwords.')
    console.log('Add --truncate to --write to permanently delete ALL documents in the configured user, story and comment collections before seeding.')
    return
  }
  if (mode !== '--write') {
    const data = generateSeed()
    console.log(JSON.stringify(mode === '--json' ? data : summarize(data), null, 2))
    return
  }

  const { resolveUri } = require('./config/database.cjs')
  const hasUri = !!(process.env.MONGODB_URI || process.env.MONGO_URL)
  const dbName = process.env.MONGO_DB
  console.error(JSON.stringify({ event: 'seed.config.check', hasUri, dbName: dbName || null, truncate }))
  const uri = resolveUri(process.env)
  if (!dbName) throw new Error('Missing MONGO_DB.')
  if (/^(admin|local|config)$/i.test(dbName)) throw new Error('Reserved MONGO_DB: ' + dbName)
  const refType = process.env.CHEESE_REF_TYPE || 'string'
  if (!['string', 'objectId'].includes(refType)) throw new Error('CHEESE_REF_TYPE must be string or objectId.')

  const { MongoClient } = await import('mongodb')
  const bcrypt = await loadBcrypt()
  const demoPassword = process.env.CHEESE_SEED_PASSWORD || randomBytes(24).toString('base64url')
  console.error(JSON.stringify({ event: 'seed.password.check', minCharacters: 11, maxBytes: 72 }))
  if (Buffer.byteLength(demoPassword, 'utf8') > 72 || demoPassword.length < 11) {
    throw new Error('Use a demo password of at least 11 characters and no more than 72 UTF-8 bytes.')
  }
  console.error(JSON.stringify({ event: 'seed.config.accepted', dbName, refType, truncate,
    passwordSource: process.env.CHEESE_SEED_PASSWORD ? 'configured' : 'random' }))
  const passwordHash = await bcrypt.hash(demoPassword, 10)
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
  try {
    console.error(JSON.stringify({ event: 'seed.connect.start', dbName, srv: uri.startsWith('mongodb+srv:') }))
    await client.connect()
    console.error(JSON.stringify({ event: 'seed.connect.ready', dbName }))
    const counts = await seedMongo(client.db(dbName), {
      passwordHash, refType, truncate, reuseDemo,
      userCollection: process.env.USER_COLLECTION || 'user',
      storyCollection: process.env.STORY_COLLECTION || 'story',
      commentCollection: process.env.COMMENT_COLLECTION || 'comment',
    })
    console.log('Seeded ' + counts.users + ' users, ' + counts.stories + ' stories, and ' +
      counts.comments + ' comments and replies in ' + dbName + '.')
  } finally {
    await client.close()
  }
}

function safeMessage(error) {
  return String(error.message).replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[MongoDB URI hidden]')
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => {
    console.error(JSON.stringify({ event: 'seed.failed', reason: safeMessage(error) }))
    process.exitCode = 1
  })
}
module.exports = { generateSeed, seedMongo, summarize }
