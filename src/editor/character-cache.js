import { validEncoreId } from '../encore-catalog.js'
import releases from '../data/character-releases.json' with { type: 'json' }

export const CHARACTER_FRESH_MS = 6 * 60 * 60 * 1000
export const CHARACTER_BACKUP_MS = 30 * 24 * 60 * 60 * 1000
const schema = 1
const source = 'https://api-v2.encore.moe'
const language = 'es'
const releaseIds = Object.values(releases).flat()
const key = 'personajes-es'
export class InvalidCharacterCatalog extends Error {
  constructor() {
    super('Encore devolvió un catálogo incompleto, inválido o contradictorio.')
  }
}

const catalogError = () => new InvalidCharacterCatalog()

function resourcePath(path, gamePath = false) {
  if (path == null || path === '') return ''
  if (typeof path !== 'string' || (!/^(?:https:\/\/api-v2\.encore\.moe\/|\/?)resource\//.test(path) &&
    !(gamePath && path.startsWith('/Game/')))) throw catalogError()
  return path
}

function project(row) {
  if (!validEncoreId(row?.Id) || typeof row.Name !== 'string' || !row.Name.trim()) throw catalogError()
  for (const metadata of [row.Element, row.WeaponType]) {
    if (metadata != null && (!validEncoreId(metadata.Id) ||
      (metadata.Name != null && typeof metadata.Name !== 'string'))) throw catalogError()
  }
  return {
    Id: row.Id,
    Name: row.Name.trim(),
    RoleHeadIcon: resourcePath(row.RoleHeadIcon),
    ...(row.Element && { Element: { Id: row.Element.Id, Name: row.Element.Name } }),
    ...(row.WeaponType && { WeaponType: {
      Id: row.WeaponType.Id, Name: row.WeaponType.Name, Icon: resourcePath(row.WeaponType.Icon, true),
    } }),
  }
}

export function characterSnapshot(rows, { validatedAt, requestedAt = validatedAt }) {
  if (!Array.isArray(rows) || !rows.length || !Number.isSafeInteger(validatedAt) ||
    !Number.isSafeInteger(requestedAt) || requestedAt <= 0 || requestedAt > validatedAt) throw catalogError()
  const indexed = new Map()
  for (const row of rows) {
    const character = project(row)
    if (indexed.has(character.Id) && JSON.stringify(indexed.get(character.Id)) !== JSON.stringify(character)) {
      throw catalogError()
    }
    indexed.set(character.Id, character)
  }
  if (releaseIds.some((id) => !indexed.has(id))) throw catalogError()
  return { schema, source, language, requestedAt, validatedAt, rows: [...indexed.values()] }
}

export function readCharacterSnapshot(value, now = Date.now()) {
  if (value?.schema !== schema || value.source !== source || value.language !== language ||
    value.validatedAt > now) return null
  try {
    return characterSnapshot(value.rows, value)
  } catch {
    return null
  }
}

export function characterFreshness(snapshot, now = Date.now()) {
  if (!snapshot || now - snapshot.validatedAt >= CHARACTER_BACKUP_MS) return 'missing'
  return now - snapshot.validatedAt < CHARACTER_FRESH_MS ? 'fresh' : 'stale'
}

export function chooseCharacterSnapshot(previous, candidate) {
  if (previous && previous.requestedAt >= candidate.requestedAt) return previous
  const rows = new Map(candidate.rows.map((row) => [row.Id, row]))
  for (const row of previous?.rows ?? []) {
    const next = rows.get(row.Id)
    if (!next || (row.RoleHeadIcon && !next.RoleHeadIcon) ||
      (row.Element && !next.Element) || (row.WeaponType && !next.WeaponType)) throw catalogError()
  }
  return candidate
}

function openCache() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tacet-editor-encore', 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore('catalogs')
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new Error('La caché está ocupada.'))
    }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      if (blocked) db.close()
      else resolve(db)
    }
  })
}

async function withCache(mode, operation) {
  const db = await openCache()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('catalogs', mode)
      const store = transaction.objectStore('catalogs')
      const request = store.get(key)
      let value
      let failure
      request.onsuccess = () => {
        try {
          value = operation(readCharacterSnapshot(request.result), store)
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      transaction.oncomplete = () => resolve(value)
      transaction.onabort = () => reject(failure ?? transaction.error)
      transaction.onerror = () => reject(failure ?? transaction.error)
    })
  } finally {
    db.close()
  }
}

export function getCachedCharacters() {
  return withCache('readonly', (snapshot) => snapshot)
}

export function cacheCharacters(candidate) {
  return withCache('readwrite', (previous, store) => {
    const next = chooseCharacterSnapshot(previous, candidate)
    if (next === candidate) store.put(next, key)
    return next
  })
}
