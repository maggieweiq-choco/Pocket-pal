// API tests: start the real server against a throwaway database and call it over HTTP.
//   TEST_DATABASE_URL=postgres://... npm test
// The database is wiped (npm run reset), so it must never be a real one.
import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const DATABASE_URL = process.env.TEST_DATABASE_URL
if (!DATABASE_URL) {
  console.error('Set TEST_DATABASE_URL to a throwaway Postgres database (it gets wiped).')
  process.exit(1)
}
const serverDir = fileURLToPath(new URL('..', import.meta.url))
const env = { ...process.env, DATABASE_URL, NODE_ENV: 'test', SESSION_SECRET: 'test-secret', GITHUB_CLIENT_ID: '', GITHUB_CLIENT_SECRET: '' }

// Starts server.js on a port and waits until it answers
async function startServer(port, extraEnv = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: serverDir, env: { ...env, PORT: String(port), ...extraEnv }, stdio: 'ignore' })
  const base = `http://localhost:${port}`
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${base}/auth/login/success`)
      return { child, base }
    } catch {
      await new Promise((r) => setTimeout(r, 100))
    }
  }
  child.kill()
  throw new Error('server did not start')
}

// A tiny client that keeps the session cookie, like a browser
function client(base) {
  let cookie = ''
  const call = async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) cookie = setCookie.split(';')[0]
    const text = await response.text()
    let json = null
    try { json = JSON.parse(text) } catch {}
    return { status: response.status, json }
  }
  return {
    get: (path) => call('GET', path),
    post: (path, body = {}) => call('POST', path, body),
    put: (path, body) => call('PUT', path, body),
    me: async () => (await call('GET', '/auth/login/success')).json.user,
    cookie: () => cookie
  }
}

let server
let n = 0
const unique = () => `t${Date.now() % 100000}${n++}`
async function signUp(extra = {}) {
  const c = client(server.base)
  const name = unique()
  const res = await c.post('/auth/register', { email: `${name}@example.com`, username: name, password: 'password123', ...extra })
  return { c, name, res }
}
async function signUpWithPet() {
  const { c, name } = await signUp()
  const { json: pet } = await c.post('/api/pets', { name: 'Testy', species: 'Cat', personality: 'Curious' })
  return { c, name, pet }
}

before(async () => {
  const reset = spawnSync(process.execPath, ['config/reset.js'], { cwd: serverDir, env, encoding: 'utf8' })
  assert.equal(reset.status, 0, reset.stderr)
  server = await startServer(4100, { AUTH_RATE_LIMIT: '1000' })
})
after(() => server?.child.kill())

describe('email accounts', () => {
  test('sign up logs you in with the chosen username', async () => {
    const { c, name, res } = await signUp()
    assert.equal(res.status, 201)
    assert.equal((await c.me()).username, name)
  })

  test('emails are unique, ignoring case', async () => {
    const { name } = await signUp()
    const again = await client(server.base).post('/auth/register', { email: `${name.toUpperCase()}@EXAMPLE.com`, username: unique(), password: 'password123' })
    assert.equal(again.status, 409)
  })

  test('usernames are unique, ignoring case', async () => {
    const res = await client(server.base).post('/auth/register', { email: `${unique()}@example.com`, username: 'MAGGIE', password: 'password123' })
    assert.equal(res.status, 409) // the sample data has "maggie"
  })

  test('weak input is refused', async () => {
    assert.equal((await signUp({ password: 'short' })).res.status, 400)
    assert.equal((await signUp({ username: 'a b' })).res.status, 400)
    assert.equal((await signUp({ email: 'not-an-email' })).res.status, 400)
  })

  test('log in with the right password only', async () => {
    const { name } = await signUp()
    const wrong = await client(server.base).post('/auth/login', { email: `${name}@example.com`, password: 'wrongpassword' })
    assert.equal(wrong.status, 401)
    const c = client(server.base)
    assert.equal((await c.post('/auth/login', { email: `${name}@example.com`, password: 'password123' })).status, 200)
    assert.equal((await c.me()).username, name)
  })
})

describe('pets and coins', () => {
  test('adopting gives the starter kit', async () => {
    const { pet } = await signUpWithPet()
    assert.equal(pet.name, 'Testy')
    assert.equal(pet.coins, 100)
  })

  test('buying takes the price; you cannot spend coins you do not have', async () => {
    const { c, pet } = await signUpWithPet()
    const { json: items } = await c.get('/api/items')
    const cheap = items.find((i) => i.name === 'Cookie')
    const pricey = items.find((i) => i.name === 'Sun Hat') // 60 coins

    const bought = await c.post(`/api/pets/${pet.id}/buy`, { item_id: cheap.id })
    assert.equal(bought.status, 200)
    assert.equal(bought.json.pet.coins, 100 - cheap.price)

    assert.equal((await c.post(`/api/pets/${pet.id}/buy`, { item_id: pricey.id })).status, 200) // 95 → 35
    const broke = await c.post(`/api/pets/${pet.id}/buy`, { item_id: items.find((i) => i.name === 'Mint Skirt').id }) // 50
    assert.equal(broke.status, 400)
    const { json: after } = await c.get(`/api/pets/${pet.id}`)
    assert.equal(after.coins, 100 - cheap.price - pricey.price)
    assert.ok(after.coins >= 0)
  })

  test("only the owner can look after a pet", async () => {
    const { pet } = await signUpWithPet()
    const { c: other } = await signUp()
    assert.equal((await other.post(`/api/pets/${pet.id}/music`)).status, 403)
    assert.equal((await client(server.base).post(`/api/pets/${pet.id}/music`)).status, 401)
  })

  test('the server clamps what the game sends', async () => {
    const { c, pet } = await signUpWithPet()
    const res = await c.post(`/api/pets/${pet.id}/game/actions`, { source: 'bed', effects: { energy: 1000, coins: 1000 } })
    assert.equal(res.status, 200)
    assert.ok(res.json.effects.energy <= 45) // the bed allows at most +45
    assert.equal(res.json.effects.coins, undefined) // the game can't hand out coins
    assert.ok(res.json.pet.energy <= 100)
    assert.equal((await c.post(`/api/pets/${pet.id}/game/actions`, { source: 'cheat', effects: {} })).status, 400)
  })

  test('location is saved for the weather (rounded)', async () => {
    const { c, pet } = await signUpWithPet()
    assert.equal((await c.put(`/api/pets/${pet.id}/location`, { latitude: 999, longitude: 0 })).status, 400)
    const res = await c.put(`/api/pets/${pet.id}/location`, { latitude: 40.4862, longitude: -74.4518, city: 'New Brunswick' })
    assert.equal(res.status, 200)
    assert.equal(res.json.city, 'New Brunswick')
  })
})

describe('custom café items', () => {
  const item = (name) => ({ name, category: 'food', price: 10, hunger_effect: 5, energy_effect: 0, happiness_effect: 0 })

  test('up to 5 per account', async () => {
    const { c } = await signUpWithPet()
    for (let i = 1; i <= 5; i++) assert.equal((await c.post('/api/items', item(`Snack ${i}`))).status, 201)
    assert.equal((await c.post('/api/items', item('Snack 6'))).status, 400)
  })

  test("you can't change someone else's item, even with their pet id", async () => {
    const { c: alice, pet: alicePet } = await signUpWithPet()
    const { json: created } = await alice.post('/api/items', item('Alice Cake'))
    const { c: bob } = await signUpWithPet()
    const res = await fetch(`${server.base}/api/items/${created.id}?pet_id=${alicePet.id}`, {
      method: 'DELETE', headers: { cookie: bob.cookie() }
    })
    assert.equal(res.status, 403)
  })

  test('demo guests cannot add items or upload photos', async () => {
    const guest = client(server.base)
    await guest.post('/auth/demo')
    assert.equal((await guest.post('/api/items', item('Guest Pie'))).status, 403)
    const upload = await fetch(`${server.base}/api/uploads`, { method: 'POST', headers: { cookie: guest.cookie(), 'Content-Type': 'image/png' }, body: Buffer.from([1, 2, 3]) })
    assert.equal(upload.status, 403)
  })
})

describe('demo', () => {
  test('Try the demo gives a guest with a pet, hidden from the gallery', async () => {
    const c = client(server.base)
    assert.equal((await c.post('/auth/demo')).status, 201)
    const me = await c.me()
    assert.ok(me.is_guest)
    assert.ok(me.pet_id)
    const { json: gallery } = await c.get('/api/pets')
    assert.ok(!gallery.some((p) => p.id === me.pet_id))
  })

  test('a guest who signs up keeps the pet', async () => {
    const c = client(server.base)
    await c.post('/auth/demo')
    const guest = await c.me()
    const name = unique()
    const res = await c.post('/auth/register', { email: `${name}@example.com`, username: name, password: 'password123' })
    assert.equal(res.status, 201)
    assert.equal(res.json.keptPet, true)
    const me = await c.me()
    assert.equal(me.is_guest, false)
    assert.equal(me.pet_id, guest.pet_id)
    assert.equal(me.username, name)
  })
})

describe('privacy', () => {
  test('deleting your account removes it, its pet and its café items', async () => {
    const { c, name, pet } = await signUpWithPet()
    const { json: item } = await c.post('/api/items', { name: 'Bye Cake', category: 'food', price: 10, hunger_effect: 5, energy_effect: 0, happiness_effect: 0 })
    const res = await fetch(`${server.base}/auth/account`, { method: 'DELETE', headers: { cookie: c.cookie() } })
    assert.equal(res.status, 200)
    assert.equal(await c.me(), null)
    assert.equal((await client(server.base).get(`/api/pets/${pet.id}`)).status, 404)
    const { json: items } = await client(server.base).get('/api/items')
    assert.ok(!items.some((i) => i.id === item.id))
    const login = await client(server.base).post('/auth/login', { email: `${name}@example.com`, password: 'password123' })
    assert.equal(login.status, 401)
  })
})

describe('protection', () => {
  test('Reset Data is off in production', async () => {
    const prod = await startServer(4102, { NODE_ENV: 'production', AUTH_RATE_LIMIT: '1000' })
    try {
      const res = await fetch(`${prod.base}/api/reset`, { method: 'POST' })
      assert.equal(res.status, 403)
    } finally {
      prod.child.kill()
    }
  })

  test('too many failed logins get blocked', async () => {
    const limited = await startServer(4101, { AUTH_RATE_LIMIT: '3' })
    try {
      const c = client(limited.base)
      const statuses = []
      for (let i = 0; i < 4; i++) {
        statuses.push((await c.post('/auth/login', { email: 'nobody@example.com', password: 'wrongpassword' })).status)
      }
      assert.deepEqual(statuses, [401, 401, 401, 429])
    } finally {
      limited.child.kill()
    }
  })
})
