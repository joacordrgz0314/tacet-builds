import assert from 'node:assert/strict'
import test from 'node:test'
import { createCatalogResource, loadCatalog, loadEchoChoices, loadWeaponChoices } from '../src/editor/catalog.js'

test('Personajes abre por separado y Armas espera a su primer consumidor', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) => {
    const route = new URL(url).pathname
    if (route.endsWith('/character')) return Response.json({ roleList: [{ Id: 1512, Name: 'Lily' }] })
    assert.equal(route, '/api/es/weapon')
    return Response.json({ weapons: [{ Id: 20, Name: 'Arma', Type: 1 }] })
  })
  const armory = createCatalogResource(loadWeaponChoices)
  assert.equal(armory.getSnapshot().status, 'idle')
  assert.deepEqual((await loadCatalog()).people.map(({ id }) => id), [1512])
  assert.equal(fetchMock.mock.calls.length, 2)
  const pending = armory.load()
  assert.equal(armory.load(), pending)
  assert.equal(armory.getSnapshot().status, 'loading')
  const ready = await pending
  assert.equal(ready.status, 'ready')
  assert.equal(ready.data.weapons[0].id, 20)
  assert.equal(ready.data.preview.get(20).Name, 'Arma')
  assert.equal(await armory.load(true), ready)
  assert.equal(fetchMock.mock.calls.length, 3)
})

test('recupera un catálogo parcial sin perder referencias disponibles al fallar un reintento', async (t) => {
  const partial = { Echo: [{ Id: 30, Name: 'Eco' }] }
  const complete = { Echo: [{ Id: 30, Name: 'Eco', FetterGroups: [{ Id: 40, Name: 'Set' }] }] }
  const fetchMock = t.mock.method(globalThis, 'fetch', async (_url) => {
    switch (fetchMock.mock.calls.length) {
      case 0:
        return Response.json(partial)
      case 1:
        return new Response(null, { status: 503 })
      default:
        return Response.json(complete)
    }
  })
  const sonata = createCatalogResource(loadEchoChoices)
  const first = await sonata.load()
  assert.equal(first.status, 'error')
  assert.equal(first.data.echoes[0].id, 30)
  assert.equal((await sonata.load()).data, first.data)
  const retry = sonata.load(true)
  assert.equal(sonata.load(true), retry)
  assert.equal(sonata.getSnapshot().data, first.data)
  assert.equal((await retry).data, first.data)
  const ready = await sonata.load(true)
  assert.equal(ready.status, 'ready')
  assert.equal(ready.data.sets[0].id, 40)
  assert.equal(fetchMock.mock.calls.length, 3)
})
