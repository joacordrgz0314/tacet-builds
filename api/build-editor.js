import { isDeepStrictEqual } from 'node:util'
import { sections, validateBuild } from '../src/editor/model.js'
import { checkPublicationReferences } from '../src/editor/references.js'
import { readPreviewEditor } from '../src/editor/preview-reads.js'

const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' })
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  if (process.env.VERCEL_ENV !== 'production') return readPreviewEditor(request, response, 'builds')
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

  try {
    const session = await fetch(`${url}/auth/v1/user`, { headers: { apikey: publicKey, authorization } })
    if (!session.ok) return reply(401, { error: 'La sesión venció. Vuelve a iniciar sesión.' })
    if ((await session.json()).id !== owner) return reply(403, { error: 'Tu cuenta no tiene permiso para publicar.' })
    if (request.method === 'GET') {
      return reply(200, { ...await rpc('tacet_editor_snapshot'), canPublish: true })
    }

    const input = request.body
    if (!input || !Number.isInteger(input.characterId) || input.characterId < 1 || input.characterId > 2147483647 ||
      typeof input.fresh !== 'boolean' || (input.revision !== null && !uuid.test(input.revision ?? ''))) {
      return reply(400, { error: 'La ficha enviada no tiene un formato válido.' })
    }
    const { characterId, revision, fresh, build } = input
    let error
    try {
      error = validateBuild(build, characterId)
    } catch {
      return reply(400, { error: 'La ficha enviada no tiene un formato válido.' })
    }
    if (error) return reply(400, { error })

    const snapshot = await rpc('tacet_editor_snapshot')
    const conflict = () => reply(409, { error: 'Esta ficha cambió. Recarga el editor antes de volver a publicar.' })
    if ((snapshot.revisions[characterId] ?? null) !== revision) return conflict()
    const previous = snapshot.builds[characterId]
    const updated = { ...previous }
    if (fresh) {
      delete updated.modosBuild
      delete updated.armasPorModo
    }
    for (const section of sections) updated[section] = build[section]
    if (typeof build.enPreparacion === 'boolean') updated.enPreparacion = build.enPreparacion
    if (isDeepStrictEqual(previous, updated)) return reply(200, snapshot)

    const { error: referenceError, warnings } = await checkPublicationReferences(updated, previous, characterId)
    if (referenceError) return reply(400, { error: referenceError })

    const now = new Date()
    updated.fechaActualizacion = date.format(now)
    updated.instanteActualizacion = now.toISOString()
    const published = await rpc('tacet_publish_build', { p_id: characterId, p_expected: revision, p_content: updated })
    if (!published) return conflict()
    snapshot.builds[characterId] = updated
    snapshot.revisions[characterId] = published
    return reply(200, { ...snapshot, warnings })
  } catch (error) {
    console.error(error.message)
    return reply(502, { error: 'No se pudo acceder al catálogo del editor.' })
  }
}
