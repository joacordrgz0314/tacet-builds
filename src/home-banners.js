import { useEffect, useState } from 'react'
import { supabaseKey, supabaseUrl } from './build-catalog.js'

export function bannerUrl(path) {
  return `${supabaseUrl}/storage/v1/object/public/tacet-banners/${path}`
}

export function useHomeBanners() {
  const configured = Boolean(supabaseUrl && supabaseKey)
  const [banners, setBanners] = useState(configured ? undefined : null)
  useEffect(() => {
    if (!configured) return undefined
    const abort = new AbortController()
    fetch(`${supabaseUrl}/rest/v1/rpc/tacet_public_banners`, {
      headers: { apikey: supabaseKey },
      cache: 'no-store',
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6000)]),
    }).then(async (response) => {
      if (!response.ok) throw new Error('No se pudo leer Inicio.')
      const data = await response.json()
      if (!abort.signal.aborted) setBanners(Array.isArray(data) ? data : null)
    }).catch(() => {
      if (!abort.signal.aborted) setBanners([])
    })
    return () => abort.abort()
  }, [configured])
  return banners
}
