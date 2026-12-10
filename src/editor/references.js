import { getPublicationReferences } from '../api.js'

function collectReferences(build, characterId) {
  const people = new Set([characterId])
  const weapons = new Set(build.armas.map(({ id }) => id))
  const echoes = new Set()
  const sets = new Set()
  for (const { ecoPrincipal, sets: pieces = [] } of [build.ecos, ...(build.ecos.alternativas ?? [])]) {
    if (ecoPrincipal != null) echoes.add(ecoPrincipal)
    for (const { id } of pieces) sets.add(id)
  }
  for (const { configuracion, variantes = [] } of build.equipos) {
    for (const members of [configuracion, ...variantes.flatMap(({ configuraciones }) => configuraciones)]) {
      for (const { id, setId, sets: pieces } of members) {
        people.add(id)
        if (!pieces && setId != null) sets.add(setId)
        for (const piece of pieces ?? []) sets.add(piece.id)
      }
    }
  }
  return { people, weapons, echoes, sets }
}

export async function checkPublicationReferences(build, previous, characterId) {
  const ids = collectReferences(build, characterId)
  const { people, arms, sonata } = await getPublicationReferences({
    weapons: ids.weapons.size > 0,
    echoes: ids.echoes.size > 0 || ids.sets.size > 0,
  })
  const warnings = []
  for (const [references, items, label] of [
    [ids.people, people?.items, 'personajes'],
    [ids.weapons, arms?.items, 'armas'],
    [ids.echoes, sonata?.echoes, 'ecos'],
    [ids.sets, sonata?.sets, 'sets'],
  ]) {
    const missing = [...references].filter((id) => !items?.has(id))
    if (missing.length) warnings.push(`Encore no confirmó estos IDs de ${label}: ${missing.join(', ')}.`)
  }

  const previousWeapons = new Set((previous?.armas ?? []).map(({ id }) => id))
  const expected = people?.types.get(characterId)
  for (const id of ids.weapons) {
    if (!arms?.items.has(id)) continue
    const actual = arms?.types.get(id)
    if (expected == null || actual == null) {
      warnings.push(`Encore no confirmó la compatibilidad del arma ${id}.`)
    } else if (actual !== expected) {
      const name = arms.items.get(id)?.Name || id
      const message = `El arma «${name}» no es compatible con el tipo de arma del personaje.`
      if (!previousWeapons.has(id)) return { error: message, warnings }
      warnings.push(`${message} La recomendación ya estaba guardada.`)
    }
  }
  return { error: '', warnings }
}
