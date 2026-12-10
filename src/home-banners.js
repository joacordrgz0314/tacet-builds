import { useEffect, useSyncExternalStore } from 'react'
import { supabaseKey, supabaseUrl } from './build-catalog.js'

const configured = Boolean(supabaseUrl && supabaseKey)
const listeners = new Set()
let snapshot = { banners: configured ? undefined : null, readError: false }
let inFlight

const getSnapshot = () => snapshot
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function updateBanners(banners, readError = false) {
  if (Object.is(snapshot.banners, banners) && snapshot.readError === readError) return
  snapshot = { banners, readError }
  for (const listener of listeners) listener()
}

function refreshBanners() {
  if (!configured || inFlight) return
  inFlight = fetch(`${supabaseUrl}/rest/v1/rpc/tacet_public_banners`, {
    headers: { apikey: supabaseKey },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  }).then(async (response) => {
    if (!response.ok) throw new Error('No se pudo leer Inicio.')
    const data = await response.json()
    if (data !== null && !Array.isArray(data)) throw new Error('La lista de banners no tiene un formato válido.')
    updateBanners(data)
  }).catch(() => {
    if (snapshot.banners === undefined) updateBanners(undefined, true)
  }).finally(() => {
    inFlight = undefined
  })
}

export function bannerUrl(path) {
  return `${supabaseUrl}/storage/v1/object/public/tacet-banners/${path}`
}

export function useHomeBanners() {
  useEffect(refreshBanners, [])
  return useSyncExternalStore(subscribe, getSnapshot)
}
