import assert from 'node:assert/strict'
import test from 'node:test'
import builds from '../api/build-editor.js'
import banners from '../api/home-banners.js'

const endpoints = [builds, banners]
const revision = '00000000-0000-0000-0000-000000000001'

function useEnvironment(t, environment) {
  const previous = process.env.VERCEL_ENV
  t.after(() => {
    if (previous === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = previous
  })
  if (environment === undefined) delete process.env.VERCEL_ENV
  else process.env.VERCEL_ENV = environment
}

async function request(handler, method, authorization = 'Bearer titular-ficticio') {
  const headers = {}
  const result = { headers }
  await handler({
    method,
    url: '/api/home-banners?url=https://otro.invalid/',
    headers: { authorization, host: 'otro.invalid', cookie: 'ficticia', 'x-http-method-override': 'PUT' },
    body: { characterId: 1, revision, banners: [{ characterId: 1, image: 'ficticia' }] },
  }, {
    setHeader(name, value) { headers[name] = value },
    status(status) {
      result.status = status
      return { json(data) { result.data = data } }
    },
  })
  return result
}

test('las dos funciones deniegan llamadas directas de escritura fuera de Production sin hacer fetch', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', async () => assert.fail('Se alcanzó un servicio remoto'))
  for (const environment of ['preview', 'development', 'desconocido', undefined]) {
    await t.test(environment ?? 'sin entorno', async (t) => {
      useEnvironment(t, environment)
      for (const handler of endpoints) {
        for (const method of ['PUT', 'POST', 'PATCH', 'DELETE']) {
          const result = await request(handler, method)
          assert.equal(result.status, 405)
          assert.equal(result.headers.Allow, 'GET')
        }
        if (environment !== 'preview') assert.equal((await request(handler, 'GET')).status, 503)
      }
    })
  }
  assert.equal(network.mock.callCount(), 0)
})

test('Preview reenvía únicamente las dos lecturas autenticadas a Production', async (t) => {
  useEnvironment(t, 'preview')
  const expected = [
    ['https://tacet-builds.vercel.app/api/build-editor', { builds: {}, revisions: {}, canPublish: false }],
    ['https://tacet-builds.vercel.app/api/home-banners', { banners: null, revision }],
  ]
  let index = 0
  const network = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const [target, snapshot] = expected[index++]
    assert.equal(url, target)
    assert.equal(options.method, 'GET')
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    assert.deepEqual(options.headers, { Authorization: 'Bearer titular-ficticio', Accept: 'application/json' })
    assert.equal(options.body, undefined)
    return Response.json({ ...snapshot, canPublish: true })
  })
  for (const [index, handler] of endpoints.entries()) {
    assert.equal((await request(handler, 'GET', '')).status, 401)
    const result = await request(handler, 'GET')
    assert.equal(result.status, 200)
    assert.equal(result.headers['Cache-Control'], 'no-store')
    assert.deepEqual(result.data, expected[index][1])
  }
  assert.equal(network.mock.callCount(), 2)
})

test('Preview conserva 401 y 403 y rechaza redirecciones o snapshots inválidos sin propagar el cuerpo remoto', async (t) => {
  useEnvironment(t, 'preview')
  for (const handler of endpoints) {
    const outcomes = [401, 403, 302, 200]
    const network = t.mock.method(globalThis, 'fetch', async () => Response.json({ datos: 'privados' }, { status: outcomes.shift() }))
    for (const status of [401, 403, 502, 502]) {
      const result = await request(handler, 'GET')
      assert.equal(result.status, status)
      assert.equal(result.data.datos, undefined)
    }
    network.mock.restore()
  }
})
