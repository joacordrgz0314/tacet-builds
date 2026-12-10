import assert from 'node:assert/strict'
import test from 'node:test'
import { characterIndex, echoIndex, visibleCharacters, weaponIndex } from '../src/encore-catalog.js'
import { checkPublicationReferences } from '../src/editor/references.js'

const character = (Id, Name = 'Homónimo', type = 2) => ({ Id, Name, WeaponType: { Id: type } })
const build = {
  armas: [{ id: 20 }],
  ecos: {
    ecoPrincipal: 31,
    sets: [{ id: 41, piezas: 5 }],
    alternativas: [{ ecoPrincipal: 32, sets: [{ id: 42, piezas: 2 }] }],
  },
  equipos: [{
    configuracion: [{ id: 1 }, { id: 2, setId: 43 }],
    variantes: [{
      id: 3,
      configuraciones: [[{ id: 1 }, { id: 2 }, { id: 3, sets: [{ id: 44, piezas: 5 }] }]],
    }],
  }],
}

function encore(t, data) {
  return t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    assert.ok(signal instanceof AbortSignal)
    const response = data[new URL(url).pathname]
    if (response instanceof Error) throw response
    return response ? Response.json(response) : new Response(null, { status: 503 })
  })
}

test('conserva homónimos y colapsa solo los pares conocidos del Errante con respaldo por ID', () => {
  const catalog = characterIndex([
    character(1), character(2), character(1, 'Fila duplicada', 3), { Name: 'Sin ID' },
    character(1502, 'Errante: Espectro'), character(1501, 'Errante: Espectro'),
    character(1408, 'Errante: Aero'), character(1406, 'Errante: Aero'),
    character(1310, 'Errante: Electro'), character(1309, 'Errante: Electro'),
    character(1605, 'Errante: Destrucción'),
  ])
  assert.deepEqual(visibleCharacters(catalog).map(({ Id }) => Id), [1, 2, 1501, 1406, 1309, 1605])
  assert.equal(catalog.items.get(1502).Name, 'Errante: Espectro')
  assert.equal(catalog.types.get(1), null)
  assert.equal(catalog.types.get(2), 2)
})

test('indexa armas, ecos y sets por ID, omite entradas sin ID y conserva respaldo de icono', () => {
  const weapons = weaponIndex([
    { Id: 20, Name: 'Arma A', Type: 1 }, { Id: 20, Name: 'Arma A', Type: 2 },
    { Id: 21, Name: 'Arma B', Type: 2 }, { Id: 21, Name: 'Arma B', Type: 2 },
    { Id: 22, Name: 'Arma C' }, { Id: '23', Name: 'ID incorrecto' }, null,
  ])
  assert.deepEqual([...weapons.items.keys()], [20, 21, 22])
  assert.deepEqual([...weapons.types.values()], [null, 2, null])
  const { echoes, sets } = echoIndex([
    { Id: 31, Name: 'Eco A', IconMiddle: '/medio', FetterGroups: [{ Id: 41, Name: 'Set A' }, { Name: 'Sin ID' }] },
    { Id: 32, Name: 'Eco B', FetterGroups: [{ Id: 41, Name: 'Set repetido' }, { Id: 42, Name: 'Set B' }] },
    { Name: 'Eco sin ID' }, null,
  ])
  assert.deepEqual([...echoes.keys()], [31, 32])
  assert.equal(echoes.get(31).icon, '/medio')
  assert.deepEqual([...sets.values()].map(({ Name }) => Name), ['Set A', 'Set B'])
})

test('advierte referencias ausentes en principal, alternativas y equipos aunque otra fuente falle', async (t) => {
  encore(t, {
    '/api/es/character': { roleList: [character(1), character(2)] },
    '/api/es/weapon': new TypeError('Fallo temporal'),
    '/api/es/echo': { Echo: [{ Id: 31, FetterGroups: [{ Id: 41 }] }] },
  })
  assert.deepEqual(await checkPublicationReferences(build, undefined, 1), {
    error: '',
    warnings: [
      'Encore no confirmó estos IDs de personajes: 3.',
      'Encore no confirmó estos IDs de armas: 20.',
      'Encore no confirmó estos IDs de ecos: 32.',
      'Encore no confirmó estos IDs de sets: 42, 43, 44.',
    ],
  })
})

test('los tipos incompatibles ya guardados se advierten y las referencias del Errante ocultas se resuelven', async (t) => {
  const fetchMock = encore(t, {
    '/api/es/character': { roleList: [character(1501), character(1502)] },
    '/api/es/weapon': { weapons: [{ Id: 20, Name: 'Histórica', Type: 3 }] },
  })
  const legacy = { armas: [{ id: 20 }], ecos: {}, equipos: [] }
  const result = await checkPublicationReferences(legacy, legacy, 1502)
  assert.deepEqual(result, {
    error: '',
    warnings: ['El arma «Histórica» no es compatible con el tipo de arma del personaje. La recomendación ya estaba guardada.'],
  })
  assert.equal(fetchMock.mock.calls.length, 2)
})

test('una respuesta vacía o mal formada no demuestra invalidez', async (t) => {
  encore(t, { '/api/es/character': { roleList: [] }, '/api/es/weapon': { weapons: {} } })
  const result = await checkPublicationReferences({ armas: [{ id: 20 }], ecos: {}, equipos: [] }, undefined, 1)
  assert.equal(result.error, '')
  assert.equal(result.warnings.length, 2)
})

test('las llamadas públicas comparten peticiones, cruzan idiomas por ID y mantienen las rutas verificadas', async (t) => {
  const api = await import('../src/api.js')
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) => {
    const route = new URL(url).pathname
    if (route === '/api/es/character') return Response.json({ roleList: [character(1), character(2)] })
    if (route === '/api/en/character') return Response.json({ roleList: [character(2, 'Second'), character(1, 'First')] })
    assert.equal(route, '/api/es/weapon')
    return Response.json({ weapons: [{ Id: 20, Name: 'Un arma', Type: 2 }] })
  })
  const [roster, , weapons, editorWeapons] = await Promise.all([
    api.getCharacters(), api.getSpanishCharacters(), api.getWeapons(), api.getWeaponCatalog(),
  ])
  assert.deepEqual(roster.map(({ Name, EnName }) => [Name, EnName]), [
    ['Homónimo', 'First'], ['Homónimo', 'Second'],
  ])
  assert.equal(weapons, editorWeapons.items)
  assert.match(await api.resolveCardArt(1309), /T_IconRole_Pile_zhujuenan_UI\.webp$/)
  const directory = 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconRolePile/'
  for (const [id, name] of [[1512, 'Lili'], [1212, 'jingran'], [1413, 'qingxiao'], [1207, 'lupa']]) {
    assert.equal(await api.resolveCardArt(id), `${directory}T_IconRole_Pile_${name}_UI.webp`)
  }
  assert.match(api.knownPortrait(1312), /T_ActivityRoleSuoMing\.webp$/)
  assert.equal(fetchMock.mock.calls.length, 3)
})

test('recupera rutas de arte fallidas y comparte el detalle de Release de Lily con su ficha', async (t) => {
  const api = await import('../src/api.js?recuperacion-arte')
  const replacement = '/resource/lily-actualizada.webp'
  const portrait = 'https://api-v2.encore.moe/resource/lily-retrato.webp'
  const qingxiao = 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconRolePile/T_IconRole_Pile_qingxiao_UI.webp'
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/1512')) {
      return Response.json({ FormationRoleCard: replacement, RolePortrait: portrait })
    }
    if (url.endsWith('/1413?v=Beta')) {
      return Response.json({ FormationRoleCard: qingxiao })
    }
    assert.ok(url.endsWith('/1507?v=Beta'))
    return Response.json({ Skins: [{ FormationRoleCard: '/resource/zani.webp' }] })
  })

  const failed = await api.resolveCardArt(1512)
  api.rememberCardArt(1512, failed)
  const [recovered, sharedPortrait] = await Promise.all([
    api.recoverCardArt(1512, failed), api.getCharacterPortrait(1512), api.getCharacterMaterials(1512),
  ])
  assert.equal(recovered, `https://api-v2.encore.moe${replacement}`)
  assert.equal(sharedPortrait, portrait)
  api.rememberCardArt(1512, recovered)
  assert.equal(await api.resolveCardArt(1512), recovered)
  assert.equal(await api.resolveCardArt(1507), 'https://api-v2.encore.moe/resource/zani.webp')
  assert.equal(await api.recoverCardArt(1413, qingxiao), '')
  assert.equal(await api.resolveCardArt(1413), '')
  assert.equal(fetchMock.mock.calls.length, 3)
})

test('los seis elementos conocidos usan los glifos verificados sin pedir detalles', async (t) => {
  const { loadElementIcons } = await import('../src/api.js?conocidos')
  const fetchMock = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('No se esperaba un detalle')
  })
  const names = ['Ice', 'Fire', 'Thunder', 'Wind', 'Light', 'Dark']
  const directory = 'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/'
  const rows = names.map((_, index) => ({ Element: { Id: index + 1, Icon: '/icono-del-listado' } }))
  const icons = []
  loadElementIcons([...rows, rows[0], {}, { Element: { Id: '2' } }], (...args) => icons.push(args))
  assert.deepEqual(icons, names.map((name, index) => [index + 1, `${directory}T_IconElement${name}1_UI.webp`]))
  assert.equal(fetchMock.mock.calls.length, 0)
})

test('un elemento desconocido puede recuperarse y compartir su detalle con el arte', async (t) => {
  const { loadElementIcons, resolveCardArt } = await import('../src/api.js?desconocidos')
  const elementIcon = 'https://api-v2.encore.moe/resource/futuro.webp'
  const cardArt = 'https://api-v2.encore.moe/resource/arte.webp'
  let failed = true
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).pathname, '/api/es/character/9999')
    return failed ? new Response(null, { status: 503 })
      : Response.json({ ElementIcon: elementIcon, FormationRoleCard: cardArt })
  })
  const rows = [{ Element: { Id: 99 } }, { Id: 9999, Element: { Id: 99 } }]
  const icons = []
  const receive = (...args) => icons.push(args)
  loadElementIcons(rows, receive)
  await new Promise(setImmediate)
  assert.deepEqual(icons, [])
  assert.equal(fetchMock.mock.calls.length, 1)

  failed = false
  const received = new Promise(resolve => loadElementIcons(rows, (...args) => {
    receive(...args)
    resolve()
  }))
  const [art] = await Promise.all([resolveCardArt(9999), received])
  assert.equal(art, cardArt)
  loadElementIcons(rows, receive)
  assert.deepEqual(icons, [[99, elementIcon], [99, elementIcon]])
  assert.equal(fetchMock.mock.calls.length, 2)
})
