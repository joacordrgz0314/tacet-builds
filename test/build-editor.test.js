import assert from 'node:assert/strict'
import test from 'node:test'
import handler from '../api/build-editor.js'

const originalRevision = '00000000-0000-0000-0000-000000000001'
const nextRevision = '00000000-0000-0000-0000-000000000002'
const build = { ecos: { stats: ['Coste 4: Daño CRIT'] }, armas: [], equipos: [], enPreparacion: false }
const original = {
  ...build,
  fechaActualizacion: '2026-01-01',
  modosBuild: [{ modo: 'Histórico' }],
  armasPorModo: [{ modo: 'Histórico', armas: [] }],
}

function setup(t) {
  const env = {
    VERCEL_ENV: 'production',
    SUPABASE_URL: 'https://editor.invalid',
    SUPABASE_PUBLISHABLE_KEY: 'publica-ficticia',
    SUPABASE_SECRET_KEY: 'privada-ficticia',
    TACET_EDITOR_OWNER_ID: 'propietario',
  }
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key]
    process.env[key] = value
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
  }
  const state = {
    fail: false,
    conflict: false,
    encore: {
      character: { roleList: [{ Id: 1, Name: 'Personaje', WeaponType: { Id: 2 } }] },
      weapon: { weapons: [{ Id: 20, Name: 'Arma de otro tipo', Type: 3 }] },
    },
    snapshot: { builds: { 1: original }, revisions: { 1: originalRevision } },
  }
  t.mock.method(console, 'error', () => {})
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const remote = new URL(url)
    if (remote.origin === 'https://api-v2.encore.moe') {
      const payload = state.encore[remote.pathname.split('/').at(-1)]
      return payload ? Response.json(payload) : new Response(null, { status: 503 })
    }
    assert.equal(remote.origin, env.SUPABASE_URL)
    if (remote.pathname === '/auth/v1/user') {
      assert.equal(options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY)
      if (options.headers.authorization === 'Bearer vencida') return new Response(null, { status: 401 })
      const id = options.headers.authorization === 'Bearer titular' ? env.TACET_EDITOR_OWNER_ID : 'ajena'
      return Response.json({ id })
    }
    assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY)
    if (remote.pathname.endsWith('/tacet_editor_snapshot')) return Response.json(state.snapshot)
    assert.equal(remote.pathname, '/rest/v1/rpc/tacet_publish_build')
    if (state.fail) return new Response(null, { status: 503 })
    const { p_id, p_expected, p_content } = JSON.parse(options.body)
    const { builds, revisions } = state.snapshot
    if (state.conflict || revisions[p_id] !== p_expected) return Response.json(null)
    state.snapshot = { builds: { ...builds, [p_id]: p_content }, revisions: { ...revisions, [p_id]: nextRevision } }
    return Response.json(nextRevision)
  })
  const calls = () => fetchMock.mock.calls.map(({ arguments: [url] }) => new URL(url).pathname.split('/').at(-1))

  async function request(method, { authorization = 'Bearer titular', body = {} } = {}) {
    const result = {}
    const response = {
      setHeader() {},
      status(status) {
        result.status = status
        return { json: (data) => { result.data = data } }
      },
    }
    await handler({
      method,
      headers: { authorization },
      body: { characterId: 1, fresh: false, build, revision: originalRevision, ...body },
    }, response)
    return result
  }
  return { state, calls, request }
}

test('el editor exige sesión y cuenta propietaria antes de leer o escribir', async (t) => {
  const { calls, request } = setup(t)
  assert.equal((await request('PUT', { authorization: '' })).status, 401)
  assert.deepEqual(calls(), [])
  assert.equal((await request('PUT', { authorization: 'Bearer vencida' })).status, 401)
  assert.equal((await request('GET', { authorization: 'Bearer ajena' })).status, 403)
  assert.deepEqual(calls(), ['user', 'user'])
  const read = await request('GET')
  assert.equal(read.status, 200)
  assert.equal(read.data.canPublish, true)
  assert.deepEqual(calls(), ['user', 'user', 'user', 'tacet_editor_snapshot'])
})

test('rechaza estadísticas y variantes inválidas antes de consultar o publicar la revisión', async (t) => {
  const { calls, request } = setup(t)
  const stats = await request('PUT', { body: { build: { ...build, ecos: { stats: ['Coste 1: Daño CRIT'] } } } })
  assert.equal(stats.status, 400)
  assert.match(stats.data.error, /coste 1/)
  const team = {
    configuracion: [{ id: 1 }, { id: 2 }, { id: 3 }],
    variantes: [{ id: 4, configuraciones: [[{ id: 1 }, { id: 2 }, { id: 5 }]] }],
  }
  const variant = await request('PUT', { body: { build: { ...build, equipos: [team] } } })
  assert.equal(variant.status, 400)
  assert.match(variant.data.error, /apoyo alternativo/)
  assert.deepEqual(calls(), ['user', 'user'])
})

test('una publicación sin cambios conserva revisión y fecha', async (t) => {
  const { state, calls, request } = setup(t)
  const result = await request('PUT')
  assert.equal(result.status, 200)
  assert.deepEqual(result.data, state.snapshot)
  assert.deepEqual(calls(), ['user', 'tacet_editor_snapshot'])
})

test('distingue revisión obsoleta de un conflicto durante la escritura', async (t) => {
  const { state, calls, request } = setup(t)
  const change = { ...build, enPreparacion: true }
  assert.equal((await request('PUT', { body: { build: change, revision: nextRevision } })).status, 409)
  assert.deepEqual(calls(), ['user', 'tacet_editor_snapshot'])
  state.conflict = true
  assert.equal((await request('PUT', { body: { build: change } })).status, 409)
  assert.equal(calls().at(-1), 'tacet_publish_build')
  assert.equal(state.snapshot.revisions[1], originalRevision)
  assert.deepEqual(state.snapshot.builds[1], original)
})

test('permite releer y reintentar tras un fallo, conservando los modos históricos', async (t) => {
  const { state, request } = setup(t)
  const change = { ...build, enPreparacion: true }
  state.fail = true
  const failed = await request('PUT', { body: { build: change } })
  assert.equal(failed.status, 502)
  assert.match(failed.data.error, /No se pudo/)
  const previous = await request('GET')
  assert.equal(previous.status, 200)
  assert.equal(previous.data.revisions[1], originalRevision)
  assert.deepEqual(previous.data.builds[1], original)

  state.fail = false
  const saved = await request('PUT', { body: { build: change, revision: previous.data.revisions[1] } })
  assert.equal(saved.status, 200)
  assert.equal(saved.data.revisions[1], nextRevision)
  assert.equal(saved.data.builds[1].enPreparacion, true)
  assert.deepEqual(saved.data.builds[1].modosBuild, original.modosBuild)
  assert.deepEqual(saved.data.builds[1].armasPorModo, original.armasPorModo)
  assert.deepEqual(saved.data.warnings, [])
  assert.deepEqual((await request('GET')).data, { ...state.snapshot, canPublish: true })
})

test('impide publicar una incompatibilidad confirmada y permite publicar datos desconocidos con aviso', async (t) => {
  const { state, calls, request } = setup(t)
  const payload = { body: { build: { ...build, armas: [{ id: 20, refinamiento: 'R1' }] } } }
  const rejected = await request('PUT', payload)
  assert.equal(rejected.status, 400)
  assert.match(rejected.data.error, /no es compatible/)
  assert.ok(!calls().includes('tacet_publish_build'))
  assert.equal(state.snapshot.revisions[1], originalRevision)

  state.encore.weapon.weapons.push({ Id: 20, Name: 'Tipo en conflicto', Type: 2 })
  const saved = await request('PUT', payload)
  assert.equal(saved.status, 200)
  assert.deepEqual(saved.data.warnings, ['Encore no confirmó la compatibilidad del arma 20.'])
  assert.deepEqual(state.snapshot.builds[1].armas, [{ id: 20, refinamiento: 'R1' }])
})
