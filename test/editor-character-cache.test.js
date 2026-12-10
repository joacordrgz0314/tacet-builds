import assert from 'node:assert/strict'
import test from 'node:test'
import releases from '../src/data/character-releases.json' with { type: 'json' }
import {
  characterFreshness, characterSnapshot, chooseCharacterSnapshot, readCharacterSnapshot,
  CHARACTER_BACKUP_MS, CHARACTER_FRESH_MS, InvalidCharacterCatalog,
} from '../src/editor/character-cache.js'

const now = 1_800_000_000_000
const roster = Object.values(releases).flat().map((Id) => ({ Id, Name: `Personaje ${Id}` }))
const extra = { Id: 9999, Name: 'Personaje nuevo' }
const candidate = (rows, validatedAt = now) => characterSnapshot(rows, { validatedAt })

test('la copia de Personajes conserva solo campos públicos y valida sus metadatos', () => {
  const snapshot = candidate([{ ...roster[0], token: 'privado', Element: { Id: 1, extra: true } }, ...roster.slice(1)])
  assert.deepEqual(snapshot.rows[0], { ...roster[0], RoleHeadIcon: '', Element: { Id: 1, Name: undefined } })
  assert.deepEqual(readCharacterSnapshot(snapshot, now), snapshot)
  for (const change of [{ schema: 2 }, { language: 'en' }, { source: 'otra' }, { validatedAt: now + 1 }, { rows: [] }]) {
    assert.equal(readCharacterSnapshot({ ...snapshot, ...change }, now), null)
  }
})

test('distingue copia fresca, respaldo desactualizado y copia vencida', () => {
  const snapshot = candidate(roster)
  assert.equal(characterFreshness(snapshot, now + CHARACTER_FRESH_MS - 1), 'fresh')
  assert.equal(characterFreshness(snapshot, now + CHARACTER_FRESH_MS), 'stale')
  assert.equal(characterFreshness(snapshot, now + CHARACTER_BACKUP_MS - 1), 'stale')
  assert.equal(characterFreshness(snapshot, now + CHARACTER_BACKUP_MS), 'missing')
  assert.equal(characterFreshness(null, now), 'missing')
})

test('rechaza catálogos vacíos, parciales, inválidos y contradictorios antes de persistirlos', () => {
  for (const rows of [undefined, [], roster.slice(1), [...roster, { Id: -1, Name: 'Inválido' }],
    [...roster, { ...roster[0], Name: 'Contradictorio' }],
    [...roster, { ...extra, RoleHeadIcon: 'https://example.invalid/resource/a.webp' }]]) {
    assert.throws(() => candidate(rows), InvalidCharacterCatalog)
  }
})

test('la comparación transaccional conserva la copia más reciente y rechaza pérdidas de cobertura', () => {
  const previous = candidate([...roster, extra])
  const older = characterSnapshot(roster, { requestedAt: now - 1, validatedAt: now + 1 })
  const incomplete = candidate(roster, now + 1)
  const replacement = candidate([...roster, extra], now + 2)
  assert.equal(chooseCharacterSnapshot(previous, older), previous)
  assert.throws(() => chooseCharacterSnapshot(previous, incomplete), InvalidCharacterCatalog)
  assert.equal(previous.validatedAt, now)
  assert.equal(chooseCharacterSnapshot(previous, replacement), replacement)
})

test('una respuesta con los mismos IDs no sustituye datos verificados si falta el tipo de arma', () => {
  const typed = { ...roster[0], WeaponType: { Id: 2, Icon: '/Game/Aki/Icon' } }
  const previous = candidate([typed, ...roster.slice(1)])
  assert.throws(() => chooseCharacterSnapshot(previous, candidate(roster, now + 1)), InvalidCharacterCatalog)
})
