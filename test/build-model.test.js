import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { secondaryCost4, validateDraftMainStats } from '../src/editor/main-stats.js'
import { draftFrom, toBuild, validateBuild } from '../src/editor/model.js'

const catalog = JSON.parse(readFileSync(new URL('../src/data/builds.json', import.meta.url), 'utf8'))
const ficha = () => ({ ecos: {}, armas: [], equipos: [] })
const member = (id, set) => ({ id, sets: set ? [{ id: set, piezas: 5 }] : [] })

test('las fichas del respaldo se convierten y validan sin diferencias de contenido', () => {
  const builds = Object.entries(catalog).filter(([id]) => /^\d+$/.test(id))
  assert.ok(builds.length)
  for (const [id, original] of builds) {
    const character = Number(id)
    const draft = draftFrom(original, character)
    const result = toBuild(draft, [])
    assert.equal(validateDraftMainStats(draft.costs), '', id)
    assert.equal(validateBuild(result, character), '', id)
    assert.deepEqual(result, original, id)
  }
  const cartethyia = draftFrom(catalog[1409], 1409)
  assert.ok(cartethyia.costs[4].rows.length)
  assert.ok(cartethyia.costs[secondaryCost4].rows.length)
})

test('las fichas históricas conservan todos sus campos durante una edición con referencias incompletas', () => {
  const builds = Object.entries(catalog).filter(([id]) => /^\d+$/.test(id))
  assert.equal(builds.length, 61)
  for (const [id, original] of builds) {
    const draft = draftFrom(original, Number(id))
    for (const people of [[], [{ id: Number(id), name: `Personaje #${id}` }]]) {
      assert.deepEqual(toBuild(draft, people), original, id)
      const enPreparacion = !draft.enPreparacion
      assert.deepEqual(toBuild({ ...draft, enPreparacion }, people), { ...original, enPreparacion }, id)
    }
  }
})

test('preserva literalmente el título histórico de un equipo al editar otra sección', () => {
  const id = 1512
  const original = structuredClone(catalog[id])
  original.equipos[0].nombre = '  Título histórico  '
  const draft = draftFrom(original, id)
  assert.deepEqual(toBuild({ ...draft, enPreparacion: true }, []), { ...original, enPreparacion: true })
})

test('estadísticas válidas, texto histórico de coste 3 y ficha en preparación', () => {
  const build = {
    ...ficha(),
    enPreparacion: true,
    ecos: {
      stats: [
        'Coste 4: ATQ % + Daño CRIT (según configuración)',
        'Coste 4: Bonificación de curación',
        'Coste 3: 2 x Daño Aero %',
        'Coste 1: 5 × PS %',
        'Coste 3: Daño elemental según el equipo',
        'Subestadísticas: ATQ > PS',
      ],
    },
  }
  assert.equal(validateBuild({ ...ficha(), enPreparacion: true }, 1), '')
  assert.equal(validateBuild(build, 1), '')
  const draft = draftFrom(build, 1)
  assert.equal(validateDraftMainStats(draft.costs), '')
  const result = toBuild(draft, [])
  assert.deepEqual(result, {
    ...build,
    ecos: { stats: build.ecos.stats.map((line) => line.replace('2 x', '2 ×')) },
  })
})

test('rechaza costes desconocidos, estadísticas incompatibles, bloques vacíos y cantidades inválidas', () => {
  const check = (stats) => validateBuild({ ...ficha(), ecos: { stats } }, 1)
  assert.match(check(['Coste 2: ATQ %']), /coste de 1, 3 o 4/)
  assert.match(check(['coste 1 : Daño CRIT']), /no es una estadística principal de coste 1/)
  assert.match(check(['Coste 3: Prob. CRIT']), /no es una estadística principal de coste 3/)
  assert.match(check(['Coste 4: Daño Aero %']), /no es una estadística principal de coste 4/)
  assert.match(check(['Coste 4: ']), /Selecciona todas/)
  assert.match(check(['Coste 3: 0 × ATQ %']), /entre 1 y 2/)
  assert.match(check(['Coste 3: 1,5 × ATQ %']), /entre 1 y 2/)
  assert.match(check(['Coste 1: 6 × ATQ %']), /entre 1 y 5/)
  assert.match(check(Array(3).fill('Coste 4: Daño CRIT')), /hasta dos bloques/)
  assert.match(check('Coste 4: Daño CRIT'), /lista de textos/)
  const draft = draftFrom(ficha(), 1)
  draft.costs[secondaryCost4] = { rows: [{ name: 'PS %', quantity: 1 }], note: '' }
  assert.match(validateDraftMainStats(draft.costs), /cada bloque de coste 4/)
  draft.costs[4].rows = [{ name: '', quantity: 1 }]
  assert.match(validateDraftMainStats(draft.costs), /Selecciona todas/)
})

function historicalBuild() {
  return {
    ...ficha(),
    enPreparacion: false,
    modosBuild: [{ modo: 'Apoyo', ecos: { nota: 'Dato histórico' } }],
    armasPorModo: [{ modo: 'Apoyo', armas: [] }],
    equipos: [{
      nombre: 'Título editorial personalizado',
      dpr: 42,
      miembros: [{ id: 1, rol: 'Rol personalizado' }, { id: 2, rol: 'Sub-DPS' }, { id: 3, rol: 'Apoyo' }],
      configuracion: [{ ...member(1, 10), secuencia: 'S2' }, member(2, 20), member(3, 30)],
      variantes: [{
        id: 4,
        rol: 'Apoyo',
        condiciones: 'Con rotación específica',
        configuraciones: [
          [member(1, 11), member(2, 20), { ...member(4, 40), refinamiento: 'R2' }],
          [member(2, 21), member(4, 41), member(1, 12)],
        ],
      }],
    }],
  }
}

test('mantiene modos, título, roles, metadatos y sets distintos por variante histórica', () => {
  const original = historicalBuild()
  const draft = draftFrom(original, 1)
  assert.deepEqual(toBuild(draft, []), { ...original, ecos: { stats: [] } })
  draft.equipos[0].supports[1].sets = [{ id: 50, piezas: 5 }]
  const result = toBuild(draft, [])
  assert.equal(validateBuild(result, 1), '')
  const variant = result.equipos[0].variantes[0]
  assert.deepEqual(variant.configuraciones.map((config) => config.find(({ id }) => id === 4).sets),
    [[{ id: 50, piezas: 5 }], [{ id: 50, piezas: 5 }]])
  assert.deepEqual(variant.configuraciones[0][2].refinamiento, 'R2')
  assert.deepEqual(original.equipos[0].variantes[0].configuraciones[1][1].sets, [{ id: 41, piezas: 5 }])
})

test('normaliza setId histórico y «ataque pesado» conservando la recomendación', () => {
  const build = historicalBuild()
  build.equipos[0].configuracion[0] = { id: 1, setId: 10 }
  build.ecos.subestadisticas = [{ nombre: 'Bonificación de daño de ataque pesado', valor: '10%' }]
  const result = toBuild(draftFrom(build, 1), [])
  assert.deepEqual(result.equipos[0].configuracion[0], { id: 1, setId: 10, sets: [{ id: 10, piezas: 5 }] })
  assert.deepEqual(result.ecos.subestadisticas,
    [{ nombre: 'Bonificación de daño de ataque cargado', valor: '10%', iconKey: 'chargedAttack' }])
  assert.equal(validateBuild(result, 1), '')
})

test('cada variante conserva el dúo y contiene al apoyo indicado, con sets de hasta cinco piezas', () => {
  const original = historicalBuild()
  assert.equal(validateBuild(original, 1), '')
  const check = (configuration) => {
    const build = historicalBuild()
    build.equipos[0].variantes[0].configuraciones.push(configuration)
    return validateBuild(build, 1)
  }
  assert.match(check([member(4), member(6), member(2)]), /incluir al dúo/)
  assert.match(check([member(1), member(2), member(5)]), /apoyo alternativo indicado/)
  assert.match(check([member(1), member(2), member(2)]), /apoyos distintos/)
  assert.match(check([member(1), member(2), { id: 4, sets: [{ id: 3, piezas: 6 }] }]), /comprueba sus sets/)
  const asSupport = historicalBuild()
  assert.equal(validateBuild(asSupport, 3), '')
  const duo = historicalBuild()
  duo.equipos[0].configuracion.pop()
  assert.equal(validateBuild(duo, 1), '')
})
