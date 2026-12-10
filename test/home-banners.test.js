import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import handler from '../api/home-banners.js'

const initialRevision = '00000000-0000-0000-0000-000000000001'
const initial = { characterId: 1, path: '1/anterior.webp', x: 20, y: 40, flipped: false, credit: '', source: '' }
const historicalPath = '1/historica.webp'
const webp = 'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89'
const replacement = {
  characterId: 1, x: 27, y: 77, flipped: true, zoom: 125,
  credit: ' Ilustración ', source: 'https://example.invalid/imagen', image: webp,
}

function setup(t) {
  const env = {
    VERCEL_ENV: 'production',
    SUPABASE_URL: 'https://supabase.invalid',
    SUPABASE_PUBLISHABLE_KEY: 'clave-pública-ficticia',
    SUPABASE_SECRET_KEY: 'clave-privada-ficticia',
    TACET_EDITOR_OWNER_ID: 'titular',
  }
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key]
    process.env[key] = value
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
  }
  t.mock.method(console, 'error', () => {})
  const state = {
    snapshot: { banners: [initial], revision: initialRevision },
    objects: new Set([initial.path, historicalPath]),
    uploads: [],
    deletes: [],
    writes: 0,
    publicationAttempts: 0,
  }
  const network = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const target = new URL(url)
    assert.equal(target.origin, env.SUPABASE_URL)
    if (target.pathname === '/auth/v1/user') {
      assert.equal(options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY)
      const token = options.headers.authorization
      if (token === 'Bearer vencida') return new Response(null, { status: 401 })
      return Response.json({ id: token === 'Bearer titular' ? 'titular' : 'ajena' })
    }
    assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY)
    if (target.pathname === '/rest/v1/rpc/tacet_banner_snapshot') return Response.json(state.invalidRead ?? state.snapshot)
    if (target.pathname === '/rest/v1/rpc/tacet_publish_banners') {
      state.publicationAttempts++
      await state.beforePublish?.()
      const { p_expected, p_banners } = JSON.parse(options.body)
      if (state.snapshot.revision !== p_expected) return Response.json(null)
      if (state.publishResult === 'unavailable') return new Response(null, { status: 503 })
      assert.ok(p_banners.every(({ path }) => state.objects.has(path)))
      state.snapshot = { banners: p_banners, revision: randomUUID() }
      state.writes++
      if (state.publishResult === 'lost') throw new Error('Respuesta perdida')
      if (state.publishResult === 'empty') return new Response(null, { status: 204 })
      if (state.publishResult === 'malformed') return Response.json(false)
      return Response.json(state.snapshot.revision)
    }
    const objectEndpoint = '/storage/v1/object/tacet-banners'
    if (options.method === 'DELETE') {
      assert.equal(target.pathname, objectEndpoint)
      const { prefixes } = JSON.parse(options.body)
      state.deletes.push(prefixes)
      assert.ok(prefixes.every((path) => state.uploads.includes(path)))
      assert.ok(prefixes.every((path) => !state.snapshot.banners.some((entry) => entry.path === path)))
      if (state.failDelete === 'network') throw new Error('Fallo de red en Storage')
      if (state.failDelete === 'http') return new Response(null, { status: 503 })
      for (const path of prefixes) state.objects.delete(path)
      return Response.json([])
    }
    assert.equal(options.method, 'POST')
    const path = target.pathname.slice(objectEndpoint.length + 1)
    assert.match(path, /^\d+\/[0-9a-f-]+\.webp$/)
    assert.equal(options.headers['Content-Type'], 'image/webp')
    assert.equal(state.objects.has(path), false)
    if (state.failUpload === state.uploads.length + 1) return new Response(null, { status: 503 })
    state.uploads.push(path)
    state.objects.add(path)
    return Response.json({})
  })
  async function request(method, { body, authorization = 'Bearer titular' } = {}) {
    const result = {}
    await handler({ method, headers: { authorization }, body }, {
      setHeader(name, value) { assert.equal(name + ': ' + value, 'Cache-Control: no-store') },
      status(status) {
        result.status = status
        return { json(data) { result.data = data } }
      },
    })
    return result
  }
  const publish = (revision = initialRevision, banners = [replacement]) => request('PUT', { body: { revision, banners } })
  return { state, network, request, publish }
}

test('solo la cuenta titular alcanza Storage y RPC privada', async (t) => {
  const { state, network, request } = setup(t)
  for (const [authorization, status] of [['', 401], ['Bearer vencida', 401], ['Bearer ajena', 403]]) {
    assert.equal((await request('PUT', { authorization })).status, status)
  }
  assert.equal(network.mock.calls.length, 2)
  assert.equal(state.publicationAttempts, 0)
})

test('una revisión obsoleta o personajes duplicados se rechazan antes de subir', async (t) => {
  const { state, publish, request } = setup(t)
  assert.equal((await publish(randomUUID())).status, 409)
  assert.equal((await publish(initialRevision, [replacement, replacement])).status, 400)
  assert.deepEqual(state.uploads, [])
  assert.equal(state.publicationAttempts, 0)
  assert.deepEqual((await request('GET')).data.banners, [initial])
  state.invalidRead = { revision: initialRevision }
  assert.equal((await request('GET')).status, 502)
  assert.equal((await publish()).status, 502)
  assert.equal(state.uploads.length, 0)
})

test('dos publicaciones en paralelo solo escriben una vez y limpian únicamente la subida perdedora', { timeout: 2000 }, async (t) => {
  const { state, publish, request } = setup(t)
  let release
  const barrier = new Promise((resolve) => { release = resolve })
  state.beforePublish = () => {
    if (state.publicationAttempts === 2) release()
    return barrier
  }
  const responses = await Promise.all([publish(), publish()])
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 409])
  assert.equal(state.writes, 1)
  const saved = (await request('GET')).data
  const [banner] = saved.banners
  assert.deepEqual(banner, {
    characterId: 1, path: banner.path, x: 27, y: 77, flipped: true,
    zoom: 125, credit: 'Ilustración', source: replacement.source,
  })
  assert.deepEqual(state.deletes, [state.uploads.filter((path) => path !== banner.path)])
  assert.deepEqual(state.objects, new Set([initial.path, historicalPath, banner.path]))
  assert.equal((await publish()).status, 409)
  assert.equal(state.uploads.length, 2)
})

for (const failDelete of [undefined, 'http', 'network']) {
  test(`una subida parcial conserva los banners previos y limita la limpieza (${failDelete ?? 'éxito'})`, async (t) => {
    const { state, publish, request } = setup(t)
    state.failUpload = 2
    state.failDelete = failDelete
    const draft = [replacement, { ...replacement, characterId: 2 }]
    assert.equal((await publish(initialRevision, draft)).status, 502)
    assert.deepEqual(state.deletes, [[state.uploads[0]]])
    assert.equal(state.objects.has(state.uploads[0]), Boolean(failDelete))
    assert.deepEqual((await request('GET')).data, { banners: [initial], revision: initialRevision })
    assert.equal(state.publicationAttempts, 0)
    assert.ok(state.objects.has(initial.path) && state.objects.has(historicalPath))

    state.failUpload = undefined
    assert.equal((await publish(initialRevision, draft)).status, 200)
    assert.equal(state.writes, 1)
    assert.equal(state.snapshot.banners.length, 2)
  })
}

for (const publishResult of ['lost', 'empty', 'malformed']) {
  test(`una respuesta de publicación incierta (${publishResult}) conserva los archivos y se verifica con una lectura`, async (t) => {
    const { state, publish, request } = setup(t)
    state.publishResult = publishResult
    assert.equal((await publish()).status, 502)
    assert.deepEqual(state.deletes, [])
    const read = await request('GET')
    assert.equal(read.status, 200)
    assert.notEqual(read.data.revision, initialRevision)
    assert.equal(read.data.banners[0].path, state.uploads[0])
    assert.ok(state.objects.has(state.uploads[0]))
    assert.equal((await publish()).status, 409)
    assert.equal(state.uploads.length, 1)
    assert.equal(state.writes, 1)
  })
}

test('si la nueva lectura conserva la revisión anterior, se puede reintentar sin perder el carrusel original', async (t) => {
  const { state, publish, request } = setup(t)
  state.publishResult = 'unavailable'
  assert.equal((await publish()).status, 502)
  assert.deepEqual(state.deletes, [])
  assert.deepEqual((await request('GET')).data.banners, [initial])
  state.publishResult = undefined
  assert.equal((await publish()).status, 200)
  assert.equal(state.writes, 1)
  assert.ok(state.objects.has(initial.path) && state.objects.has(historicalPath))
})
