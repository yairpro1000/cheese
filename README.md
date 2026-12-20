# Cheese

Cheese is a photo and video sharing app built with React, Vite, Express, MongoDB and Socket.IO.

## Local development

Use Node.js 22 or newer. Start MongoDB and create `backend/.env` with the following settings.

```dotenv
MONGO_URL=mongodb://127.0.0.1:27017
MONGO_DB=cheese_tester_db
```

Run `npm ci` and `npm run dev` in each of `backend` and `frontend-react` in separate terminals. The API listens on port 3030 by default.

For Atlas development, set `MONGODB_URI` and `MONGO_DB` in `backend/config/atlas-credentials.env` and use `npm run dev:atlas` in the backend. Set only one connection URI per environment.

## Demo data

With the backend stopped, run `npm run seed:local` or `npm run seed:atlas` from `backend` against a dedicated demo database. Set `CHEESE_SEED_PASSWORD` in the corresponding environment file before the first seed to sign in as `mia_demo`, `ben_demo` or `zoe_demo`. Subsequent seeds refresh generated data and preserve existing passwords.

## Production

Run `npm ci --include=dev` and `npm run build` from `frontend-react`. Vite replaces the generated files in `backend/public`. In `backend`, run `npm ci --omit=dev` and `node server.js` with `NODE_ENV=production`, `MONGODB_URI`, `DB_NAME` and a stable, private `SECRET`.

## Backend tests

Run `node --test tests/*.test.js` in `backend`. Set `PROFILE_TEST_URL` and `COMMENT_TEST_URL` to a local MongoDB URI to include the disposable database tests.
