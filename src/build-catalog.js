import { useEffect, useSyncExternalStore } from 'react'
import fallback from './data/builds.json'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
export const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

let builds = fallback
let loading
const listeners = new Set()
const subscribe = (callback) => {
  listeners.add(callback)
  return () => listeners.delete(callback)
}
const getSnapshot = () => builds

async function loadCatalog() {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 2000))

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/tacet_catalog`, {
      headers: { apikey: supabaseKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    }).catch(() => null)

    if (!response || response.status >= 500) continue
    if (!response.ok) return

    const catalog = await response.json().catch(() => null)
    if (!catalog?._armaPersonal) return
    builds = catalog
    for (const notify of listeners) notify()
    return
  }
}

export function useBuildCatalog() {
  useEffect(() => {
    if (!supabaseUrl || !supabaseKey || loading) return
    loading = loadCatalog()
  }, [])
  return useSyncExternalStore(subscribe, getSnapshot)
}
