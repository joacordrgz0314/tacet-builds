import test from 'node:test'
import assert from 'node:assert/strict'
import { getCatalogResultStatus, getLaunchStatus, getTeamSetStatus } from '../src/public-content-status.js'

const published = [{ characterId: 1108 }]

test('un catálogo vacío se distingue de un catálogo con búsqueda o filtros sin coincidencias', () => {
  assert.equal(getCatalogResultStatus(0, 0), 'empty')
  assert.equal(getCatalogResultStatus(2, 0), 'no-matches')
  assert.equal(getCatalogResultStatus(2, 1), 'ready')
  assert.equal(getCatalogResultStatus(2, 2), 'ready')
})

test('un fallo de personajes tiene precedencia si impide mostrar lanzamientos', () => {
  assert.equal(getLaunchStatus(published, false, 'error', false), 'error')
  assert.equal(getLaunchStatus(undefined, false, 'error', false), 'error')
  assert.equal(getLaunchStatus(null, false, 'error', false), 'error')
})

test('Inicio conserva el vacío publicado, el respaldo y los estados de banners', () => {
  assert.equal(getLaunchStatus([], false, 'error', false), 'hidden')
  assert.equal(getLaunchStatus([], false, 'loading', false), 'hidden')
  assert.equal(getLaunchStatus(published, false, 'loading', false), 'loading')
  assert.equal(getLaunchStatus(undefined, true, 'loading', false), 'error')
  assert.equal(getLaunchStatus(published, false, 'ok', true), 'ready')
  assert.equal(getLaunchStatus(null, false, 'ok', true), 'ready')
  assert.equal(getLaunchStatus(null, false, 'ok', false), 'empty')
})

test('los equipos distinguen los códigos de respaldo de los sets que necesitan resolución', () => {
  const loading = { status: 'loading' }
  const failed = { status: 'error' }
  const members = [{ id: 1108, sets: [{ id: 30, piezas: 5 }] }, { id: 1109, setId: 33 }]
  const sets = new Map([[30, { Icon: '/set-30.webp' }]])
  const resolved = { status: 'ok', data: { sets } }

  assert.equal(getTeamSetStatus([{ id: 1108, setCodigo: 'SPECx2' }], loading), 'unconfigured')
  assert.equal(getTeamSetStatus(members, loading), 'loading')
  assert.equal(getTeamSetStatus(members, failed), 'unavailable')
  assert.equal(getTeamSetStatus(members, resolved), 'unavailable')
  sets.set(33, { Name: 'Set sin icono' })
  assert.equal(getTeamSetStatus(members, resolved), 'unavailable')
  sets.set(33, { Icon: '/set-33.webp' })
  assert.equal(getTeamSetStatus(members, resolved), 'ready')
})
