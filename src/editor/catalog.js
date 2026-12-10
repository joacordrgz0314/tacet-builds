import { assetUrl, getCharacters, getEchoData, getWeaponCatalog, sortCharacters, statIconUrl } from '../api.js'
import { characterIndex, visibleCharacters } from '../encore-catalog.js'
import { mainStatRules, subStatEntries } from './main-stats.js'

const toStats = (entries) => entries.map(([name, key]) => ({ id: name, name, icon: statIconUrl(key), key }))

export const mainStats = Object.fromEntries(Object.entries(mainStatRules)
  .map(([cost, { options }]) => [cost, toStats(options)]))

export const subStats = toStats([
  ...subStatEntries, ['ATQ', 'atq'], ['PS', 'ps'], ['DEF', 'def'],
  ['Bonificación de daño de ataque básico', 'basicAttack'],
  ['Bonificación de daño de ataque cargado', 'chargedAttack'],
  ['Bonificación de daño de Habilidad de resonancia', 'resonanceSkill'],
  ['Bonificación de liberación de resonancia', 'liberation'],
])

const named = (name) => typeof name === 'string' && name.trim()
const icon = (path) => typeof path === 'string' ? assetUrl(path) : ''

export async function loadCatalog() {
  return editorPeople(await getCharacters())
}

function editorPeople(characters) {
  return {
    characters,
    people: characters.map(({ Id, Name, RoleHeadIcon }) => ({ id: Id, name: Name, icon: icon(RoleHeadIcon) })),
  }
}

export function catalogFromSnapshot({ rows }) {
  const index = characterIndex(rows)
  return editorPeople(sortCharacters(visibleCharacters(index).map((character) => ({
    ...character, referenceWeaponType: index.types.get(character.Id),
  }))))
}

export async function loadWeaponChoices(refresh) {
  const { items, types } = await getWeaponCatalog({ refresh })
  const weapons = [...items.values()].filter(({ Name }) => named(Name))
    .map(({ Id, Name, Icon, QualityId }) => ({
      id: Id, name: Name, icon: icon(Icon), type: types.get(Id), rarity: QualityId,
    }))
    .sort((a, b) => (b.rarity ?? 0) - (a.rarity ?? 0) || a.name.localeCompare(b.name, 'es'))
  return { preview: items, weapons, complete: weapons.length > 0 }
}

export async function loadEchoChoices(refresh) {
  const sonata = await getEchoData({ refresh })
  const sets = [...sonata.sets.values()].filter(({ Name }) => named(Name))
    .map(({ Id, Name, Icon }) => ({ id: Id, name: Name, icon: icon(Icon) }))
  const echoes = [...sonata.echoes].filter(([, { name }]) => named(name))
    .map(([id, echo]) => ({ id, name: echo.name, icon: icon(echo.icon) }))
  return { preview: sonata, sets, echoes, complete: sets.length > 0 && echoes.length > 0 }
}

export function createCatalogResource(read) {
  let snapshot = { status: 'idle', data: null }
  let pending
  const listeners = new Set()

  function update(status, data = snapshot.data) {
    snapshot = { status, data }
    for (const listener of listeners) listener()
  }

  function load(retry = false) {
    if (pending) return pending
    if (snapshot.status !== (retry ? 'error' : 'idle')) return Promise.resolve(snapshot)
    const refresh = retry && snapshot.data !== null
    pending = Promise.resolve().then(() => read(refresh)).then(
      (data) => {
        if (data.complete) update('ready', data)
        else update('error', snapshot.data ?? data)
      },
      () => update('error'),
    ).finally(() => { pending = undefined }).then(() => snapshot)
    update('loading')
    return pending
  }

  return {
    load,
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
