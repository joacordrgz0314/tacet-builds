import { randomUUID } from 'node:crypto'
import { isLocal, readBody, respond } from './local-server.js'

export const demoPrefix = '/__tacet-editor-demo'
const catalogPath = `${demoPrefix}/rest/v1/rpc/tacet_catalog`
const bannersPath = '/api/home-banners'
const storagePath = `${demoPrefix}/storage/v1/object/public/tacet-banners/`
const email = 'editor@example.invalid'
const password = 'tacet-demo'
const imageLimit = 512000
const bodyLimit = 3 * Math.ceil(imageLimit / 3) * 4 + 16384
const percentage = (value) => Number.isInteger(value) && value >= 0 && value <= 100

function decodeWebp(image) {
  if (typeof image !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) return null
  const bytes = Buffer.from(image, 'base64')
  return bytes.length >= 16 && bytes.length <= imageLimit &&
    bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' &&
    bytes.readUInt32LE(4) === bytes.length - 8 ? bytes : null
}

export function editorDemo() {
  const sessions = new Set()
  const images = new Map()
  let snapshot = { banners: [], revision: null }
  const token = (request) => request.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
  const authorized = (request) => sessions.has(token(request))

  function publish(input, reply) {
    if (!Array.isArray(input?.banners) || input.banners.length > 3) {
      return reply(400, { error: 'Envía hasta tres banners.' })
    }
    if (input.revision !== snapshot.revision) {
      return reply(409, { error: 'La revisión publicada de Inicio cambió. Comprueba la publicación antes de reintentar.' })
    }

    const existing = new Map(snapshot.banners.map(({ characterId, path }) => [characterId, path]))
    const ids = new Set()
    const uploads = new Map()
    const banners = []
    for (const value of input.banners) {
      const { characterId, x, y, zoom, flipped, credit = '', source = '', image } = value ?? {}
      if (!Number.isSafeInteger(characterId) || characterId <= 0 || ids.has(characterId) ||
        !percentage(x) || !percentage(y) || typeof flipped !== 'boolean' ||
        (zoom != null && (!Number.isInteger(zoom) || zoom < 100 || zoom > 300))) {
        return reply(400, { error: 'Comprueba los personajes y el encuadre.' })
      }
      if (typeof credit !== 'string' || credit.length > 120 || typeof source !== 'string' ||
        source.length > 500 || (source !== '' && !URL.canParse(source)) ||
        (source !== '' && new URL(source).protocol !== 'https:')) {
        return reply(400, { error: 'Comprueba el crédito y el enlace HTTPS de origen.' })
      }
      const bytes = image == null ? null : decodeWebp(image)
      const path = bytes ? `${characterId}/${randomUUID()}.webp` : existing.get(characterId)
      if (!path || (image != null && !bytes)) return reply(400, { error: 'Cada banner necesita una imagen WebP válida.' })
      if (bytes) uploads.set(path, bytes)
      ids.add(characterId)
      banners.push({ characterId, path, x, y, flipped, zoom: zoom ?? 100, credit: credit.trim(), source })
    }

    for (const [path, bytes] of uploads) images.set(path, bytes)
    snapshot = { banners, revision: randomUUID() }
    return reply(200, snapshot)
  }

  return {
    catalogPath,
    authorized,
    plugin: {
      name: 'tacet-editor-demo',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const url = new URL(request.url, 'http://127.0.0.1')
          const { pathname } = url
          const isBuild = pathname === '/api/build-editor'
          if (!isBuild && pathname !== bannersPath && !pathname.startsWith(`${demoPrefix}/`)) return next()
          const reply = (status, value) => respond(response, status, value)
          if (!['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(request.socket.remoteAddress) || !isLocal(request)) {
            return reply(403, { error: 'Abre el editor de prueba en localhost.' })
          }
          if (isBuild || pathname === catalogPath) return next()

          const method = request.method
          try {
            if (method === 'POST' && pathname === `${demoPrefix}/auth/v1/token` &&
              url.searchParams.get('grant_type') === 'password') {
              const input = await readBody(request, 4096)
              if (input?.email !== email || input.password !== password) {
                return reply(401, { error: 'Usa las credenciales ficticias del editor de prueba.' })
              }
              const accessToken = randomUUID()
              sessions.add(accessToken)
              return reply(200, { access_token: accessToken, user: { id: 'editor-demo', email } })
            }
            if (method === 'POST' && pathname === `${demoPrefix}/auth/v1/logout`) {
              sessions.delete(token(request))
              return reply(200, {})
            }
            if (method === 'GET' && pathname === `${demoPrefix}/rest/v1/rpc/tacet_public_banners`) {
              return reply(200, snapshot.revision === null ? null : snapshot.banners)
            }
            if (method === 'GET' && pathname.startsWith(storagePath)) {
              const bytes = images.get(pathname.slice(storagePath.length))
              if (!bytes) return reply(404, { error: 'Imagen de prueba no encontrada.' })
              response.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' })
              return response.end(bytes)
            }
            if (pathname === bannersPath) {
              if (!authorized(request)) return reply(401, { error: 'Inicia sesión en el editor de prueba.' })
              if (method === 'GET') return reply(200, snapshot)
              if (method === 'PUT') return publish(await readBody(request, bodyLimit), reply)
              return reply(405, { error: 'Método no admitido.' })
            }
            return reply(404, { error: 'Ruta de prueba no encontrada.' })
          } catch (error) {
            if (error instanceof SyntaxError) return reply(400, { error: 'Se esperaba un cuerpo JSON válido.' })
            server.config.logger.error(String(error))
            return reply(500, { error: 'Falló la simulación del editor.' })
          }
        })
      },
    },
  }
}
