const roverPairs = new Map([[1502, 1501], [1605, 1604], [1408, 1406], [1310, 1309]])
export const validEncoreId = (id) => Number.isSafeInteger(id) && id > 0
const hasName = (record) => typeof record?.Name === 'string' && Boolean(record.Name.trim())

export function indexEncore(records, { keepFirst = false, typeOf } = {}) {
  const items = new Map()
  const types = new Map()
  for (const record of Array.isArray(records) ? records : []) {
    const id = record?.Id
    if (!validEncoreId(id)) continue
    const previous = items.get(id)
    if (!previous || (!keepFirst && hasName(record)) || (!hasName(previous) && hasName(record))) {
      items.set(id, record)
    }
    if (!typeOf) continue
    const value = typeOf(record)
    const type = validEncoreId(value) ? value : null
    // Si las filas de un ID discrepan, ninguna confirma su tipo.
    types.set(id, types.has(id) && types.get(id) !== type ? null : type)
  }
  return { items, types }
}

export function characterIndex(records) {
  return indexEncore(records, { keepFirst: true, typeOf: (character) => character.WeaponType?.Id })
}

export function visibleCharacters({ items }) {
  return [...items.values()].filter(({ Id, Name }) =>
    typeof Name === 'string' && Name.trim() && !hasName(items.get(roverPairs.get(Id))))
}

export function weaponIndex(records) {
  return indexEncore(records, { typeOf: (weapon) => weapon.Type })
}

export function echoIndex(records) {
  const { items } = indexEncore(records)
  const groups = (Array.isArray(records) ? records : []).flatMap((record) =>
    validEncoreId(record?.Id) && Array.isArray(record.FetterGroups) ? record.FetterGroups : [])
  return {
    echoes: new Map([...items].map(([id, echo]) => [
      id, { name: echo.Name, icon: echo.Icon || echo.IconMiddle || '' },
    ])),
    sets: indexEncore(groups, { keepFirst: true }).items,
  }
}
