import { randomUUID } from 'node:crypto'
import { readPreviewEditor } from '../src/editor/preview-reads.js'

const bucket = 'tacet-banners'
const limit = 512000
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const percentage = (value) => Number.isInteger(value) && value >= 0 && value <= 100
const validId = (value) => Number.isInteger(value) && value > 0 && value <= 2147483647
const validSource = (source) => {
  if (source === '') return true
  if (typeof source !== 'string' || source.length > 500) return false
  try {
    return new URL(source).protocol === 'https:'
  } catch {
    return false
  }
}

function decodeImage(encoded) {
  if (typeof encoded !== 'string' || encoded.length > Math.ceil(limit / 3) * 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null
  const data = Buffer.from(encoded, 'base64')
  return data.length >= 16 && data.length <= limit &&
    data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' &&
    data.readUInt32LE(4) === data.length - 8 ? data : null
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  if (process.env.VERCEL_ENV !== 'production') return readPreviewEditor(request, response, 'banners')
  const reply = (status, data) => response.status(status).json(data)
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publicKey,
    SUPABASE_SECRET_KEY: secret, TACET_EDITOR_OWNER_ID: owner } = process.env
  if (!url || !publicKey || !secret || !owner) return reply(503, { error: 'El editor en vivo aún no está configurado.' })
  if (!['GET', 'PUT'].includes(request.method)) return reply(405, { error: 'Método no admitido.' })
  const authorization = request.headers.authorization
  if (!authorization?.startsWith('Bearer ')) return reply(401, { error: 'Inicia sesión para abrir el editor.' })

  async function rpc(name, parameters = {}) {
    const result = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: secret, 'Content-Type': 'application/json' },
      body: JSON.stringify(parameters),
    })
    if (!result.ok) throw new Error(`Error en ${name} (${result.status})`)
    return result.json()
  }

  const uploaded = []
  let publicationUncertain = false
  async function discardUploads() {
    if (!uploaded.length) return
    await fetch(`${url}/storage/v1/object/${bucket}`, {
      method: 'DELETE',
      headers: { apikey: secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: uploaded }),
    }).catch(() => {})
  }

  try {
    const session = await fetch(`${url}/auth/v1/user`, { headers: { apikey: publicKey, authorization } })
    if (!session.ok) return reply(401, { error: 'La sesión venció. Vuelve a iniciar sesión.' })
    if ((await session.json()).id !== owner) return reply(403, { error: 'Tu cuenta no tiene permiso para publicar.' })

    const snapshot = await rpc('tacet_banner_snapshot')
    if (!snapshot || (snapshot.banners !== null && !Array.isArray(snapshot.banners)) ||
      (snapshot.revision !== null && (typeof snapshot.revision !== 'string' || !uuid.test(snapshot.revision)))) {
      throw new Error('La RPC de banners devolvió una lista o revisión inesperada.')
    }
    if (request.method === 'GET') return reply(200, snapshot)
    const input = request.body
    const conflict = () => reply(409, { error: 'La revisión publicada de Inicio cambió. Comprueba la publicación antes de reintentar.' })
    if (!input || !Array.isArray(input.banners) || input.banners.length > 3 ||
      (input.revision !== null && !uuid.test(input.revision ?? ''))) {
      return reply(400, { error: 'Envía hasta tres banners con un orden válido.' })
    }
    if (input.revision !== snapshot.revision) return conflict()

    const stored = new Map((snapshot.banners ?? []).map(({ characterId, path }) => [characterId, path]))
    const ids = new Set()
    const pending = []
    for (const value of input.banners) {
      const { characterId, x, y, flipped, image, zoom, credit = '', source = '' } = value ?? {}
      if (!validId(characterId) || ids.has(characterId) || !percentage(x) || !percentage(y) || typeof flipped !== 'boolean') {
        return reply(400, { error: 'Comprueba los personajes y el encuadre.' })
      }
      if (zoom != null && (!Number.isInteger(zoom) || zoom < 100 || zoom > 300)) {
        return reply(400, { error: 'El zoom debe estar entre 100 % y 300 %.' })
      }
      if (typeof credit !== 'string' || credit.length > 120 || !validSource(source)) {
        return reply(400, { error: 'Comprueba el crédito y el enlace HTTPS de origen.' })
      }
      const data = image == null ? null : decodeImage(image)
      const path = data ? `${characterId}/${randomUUID()}.webp` : stored.get(characterId)
      if (!path || (image != null && !data)) return reply(400, { error: 'Cada banner necesita una imagen WebP válida.' })
      ids.add(characterId)
      const framing = zoom != null || data ? { zoom: zoom ?? 100 } : {}
      pending.push({ banner: { characterId, path, x, y, flipped, ...framing, credit: credit.trim(), source }, data })
    }

    for (const { banner, data } of pending) {
      if (!data) continue
      const result = await fetch(`${url}/storage/v1/object/${bucket}/${banner.path}`, {
        method: 'POST',
        headers: { apikey: secret, 'Content-Type': 'image/webp', 'Cache-Control': 'max-age=31536000' },
        body: data,
      })
      if (!result.ok) throw new Error(`Error al subir el banner (${result.status})`)
      uploaded.push(banner.path)
    }
    const banners = pending.map(({ banner }) => banner)
    publicationUncertain = true
    const revision = await rpc('tacet_publish_banners', { p_expected: input.revision, p_banners: banners })
    if (revision === null) {
      await discardUploads()
      return conflict()
    }
    if (typeof revision !== 'string' || !uuid.test(revision)) {
      throw new Error('La RPC de banners devolvió una revisión inesperada.')
    }
    return reply(200, { banners, revision })
  } catch (error) {
    if (!publicationUncertain) await discardUploads()
    console.error(error.message)
    return reply(502, { error: 'No se pudo confirmar la publicación de Inicio. Comprueba su estado antes de reintentar.' })
  }
}
