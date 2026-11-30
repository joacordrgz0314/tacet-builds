import { readFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('Configura la URL y la clave de servidor del proyecto de destino.')

const catalog = JSON.parse(await readFile(new URL('../src/data/builds.json', import.meta.url), 'utf8'))
const keys = Object.keys(catalog)
if (!catalog._armaPersonal || keys.some((key) => !/^([1-9][0-9]*|_.*)$/.test(key))) {
  throw new Error('El catálogo de origen tiene una estructura inesperada.')
}

async function rpc(name, parameters = {}) {
  const response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(parameters),
  })
  if (!response.ok) throw new Error(`Error en ${name} (${response.status})`)
  const body = await response.text()
  return body ? JSON.parse(body) : null
}

await rpc('tacet_import_catalog', { p_catalog: catalog })
const { builds, revisions } = await rpc('tacet_editor_snapshot')
const characters = keys.filter((key) => !key.startsWith('_'))
const missing = keys.filter((key) => !Object.hasOwn(builds, key))
if (missing.length || characters.some((key) => !revisions[key])) {
  throw new Error('La verificación encontró filas o revisiones faltantes.')
}

const changed = keys.filter((key) => !isDeepStrictEqual(catalog[key], builds[key]))
console.log(`${characters.length} fichas verificadas. ${changed.length} entradas preexistentes difieren del archivo y se conservaron.`)
