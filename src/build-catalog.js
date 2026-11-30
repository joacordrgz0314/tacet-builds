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

export function useBuildCatalog() {
  useEffect(() => {
    if (!supabaseUrl || !supabaseKey || loading) return
    loading = fetch(`${supabaseUrl}/rest/v1/rpc/tacet_catalog`, {
      headers: { apikey: supabaseKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    }).then(async (response) => {
      if (!response.ok) return
      const catalog = await response.json()
      if (!catalog?._armaPersonal) return
      builds = catalog
      for (const notify of listeners) notify()
    }).catch(() => {})
  }, [])
  return useSyncExternalStore(subscribe, getSnapshot)
}
