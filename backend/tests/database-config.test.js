import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

function run(env, seed = false) {
    const args = seed ? ['cheese-seed-comments.cjs', '--write'] : ['config/index.js']
    const result = spawnSync(process.execPath, args, {
        cwd: fileURLToPath(new URL('../', import.meta.url)), env, encoding: 'utf8'
    })
    const output = result.stdout + result.stderr
    assert.doesNotMatch(output, /private-value/)
    return { status: result.status, output }
}

const atlas = {
    MONGODB_URI: 'mongodb+srv://test:private-value@cluster.example.mongodb.net/',
    MONGO_DB: 'cheese_tester_db', DB_NAME: 'cheese'
}

test('database logs distinguish local, remote development and production without disclosing credentials', () => {
    for (const [env, target, name] of [
        [{}, 'local', 'cheese_tester_db'],
        [atlas, 'atlas', 'cheese_tester_db'],
        [{ ...atlas, NODE_ENV: 'production' }, 'atlas', 'cheese'],
        [{ NODE_ENV: 'production', MONGO_URL: atlas.MONGODB_URI }, 'atlas', 'cheese']
    ]) {
        const { status, output } = run(env)
        assert.equal(status, 0)
        assert.match(output, /database.config.check/)
        assert.match(output, /database.config.selected/)
        assert.ok(output.includes('"target":"' + target + '"'))
        assert.ok(output.includes('"dbName":"' + name + '"'))
    }
})

test('missing production URI and conflicting database choices fail before connection', () => {
    const missing = run({ NODE_ENV: 'production' })
    assert.equal(missing.status, 1)
    assert.match(missing.output, /database.config.failed.*Missing MONGO_URL/)
    for (const seed of [true, false]) {
        const { status, output } = run({ ...atlas, MONGO_URL: 'mongodb://127.0.0.1' }, seed)
        assert.equal(status, 1)
        assert.match(output, /failed.*Conflicting MONGODB_URI and MONGO_URL/)
        assert.doesNotMatch(output, /connect.start/)
    }
})

test('seed rejects short passwords with a safe diagnostic before connecting', () => {
    const { status, output } = run({ ...atlas, CHEESE_SEED_PASSWORD: 'short-demo' }, true)
    assert.equal(status, 1)
    assert.match(output, /seed.password.check/)
    assert.match(output, /seed.failed.*at least 11 characters/)
    assert.doesNotMatch(output, /short-demo|connect.start/)
})
