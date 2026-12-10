const production = 'https://tacet-builds.vercel.app'
const paths = {
  builds: '/api/build-editor',
  banners: '/api/home-banners',
}
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const isRecord = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value))

export async function readPreviewEditor(request, response, resource) {
  const reply = (status, data) => response.status(status).json(data)
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return reply(405, { error: 'La publicación solo está habilitada en Production.' })
  }
  if (process.env.VERCEL_ENV !== 'preview') {
    return reply(503, { error: 'El editor en vivo no está habilitado en este entorno.' })
  }

  const authorization = request.headers.authorization
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
    return reply(401, { error: 'Inicia sesión para abrir el editor.' })
  }

  const unavailable = () => reply(502, { error: 'No se pudo consultar el editor de producción.' })
  try {
    const upstream = await fetch(production + paths[resource], {
      method: 'GET',
      headers: { Authorization: authorization, Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (upstream.status === 401) return reply(401, { error: 'La sesión venció. Vuelve a iniciar sesión.' })
    if (upstream.status === 403) return reply(403, { error: 'Tu cuenta no tiene permiso para abrir el editor.' })
    if (!upstream.ok) return unavailable()

    const snapshot = await upstream.json()
    if (resource === 'builds' && isRecord(snapshot?.builds) && isRecord(snapshot.revisions)) {
      return reply(200, { builds: snapshot.builds, revisions: snapshot.revisions, canPublish: false })
    }
    if (resource === 'banners' && (snapshot?.banners === null || Array.isArray(snapshot?.banners)) &&
      (snapshot.revision === null || (typeof snapshot.revision === 'string' && uuid.test(snapshot.revision)))) {
      return reply(200, { banners: snapshot.banners, revision: snapshot.revision })
    }
    return unavailable()
  } catch {
    return unavailable()
  }
}
