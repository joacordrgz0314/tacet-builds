import { useEffect, useState } from 'react'
import { Launches } from '../components/HomePage.jsx'
import { bannerUrl } from '../home-banners.js'

const maximum = 3
const imageLimit = 512000
const fullImage = { x: 50, y: 50, zoom: 100 }

async function prepareImage(file) {
  if (!file.type.startsWith('image/') || file.size > 16 * 1024 * 1024) {
    throw new Error('Elige una imagen de hasta 16 MB.')
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No se pudo abrir la imagen. Prueba con un JPG, PNG o WebP.')
  })
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.84, 0.7, 0.54, 0.4]) {
      const url = canvas.toDataURL('image/webp', quality)
      if (!url.startsWith('data:image/webp;base64,')) break
      const bytes = url.slice(url.indexOf(',') + 1)
      if (Math.floor(bytes.length * 3 / 4) <= imageLimit) return { url, bytes }
    }
    throw new Error('No se pudo preparar un WebP de hasta 500 KB. Prueba con una imagen más pequeña.')
  } finally {
    bitmap.close()
  }
}

export default function HomeBannerEditor({ active, people, characters, request, dirty, setDirty }) {
  const [banners, setBanners] = useState([])
  const [revision, setRevision] = useState(null)
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState(null)
  const [newCharacter, setNewCharacter] = useState('')
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState('')
  const [notice, setNotice] = useState('')
  const [axes, setAxes] = useState({ horizontal: false, vertical: false })

  function applySnapshot(snapshot) {
    setBanners(snapshot.banners ?? [])
    setRevision(snapshot.revision)
  }

  useEffect(() => {
    if (!active || ready) return undefined
    let current = true
    request().then((snapshot) => {
      if (!current) return
      applySnapshot(snapshot)
      setSelected(snapshot.banners?.[0]?.characterId ?? null)
      setReady(true)
    }).catch((error) => { if (current) setProblem(error.message) })
    return () => { current = false }
  }, [active, ready, request])

  function change(next) {
    setBanners(next)
    setNotice('')
    setProblem('')
    setDirty(true)
  }

  const add = () => {
    const characterId = Number(newCharacter)
    if (!characterId || banners.length >= maximum || banners.some((banner) => banner.characterId === characterId)) return
    change([...banners, { characterId, ...fullImage, flipped: false }])
    setSelected(characterId)
    setNewCharacter('')
  }

  function update(characterId, fields) {
    change(banners.map((banner) => banner.characterId === characterId ? { ...banner, ...fields } : banner))
  }

  async function upload(event, characterId) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPending(true)
    setProblem('')
    try {
      const image = await prepareImage(file)
      update(characterId, { image, ...fullImage })
    } catch (error) {
      setProblem(error.message)
    } finally {
      setPending(false)
    }
  }

  function move(index, delta) {
    const next = [...banners]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    change(next)
  }

  async function publish() {
    setPending(true)
    setProblem('')
    try {
      const content = banners.map(({ characterId, x, y, zoom, flipped, image, credit, source }) => ({
        characterId, x, y, zoom, flipped, image: image?.bytes, credit, source: source?.trim(),
      }))
      const snapshot = await request({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, banners: content }),
      })
      applySnapshot(snapshot)
      setDirty(false)
      setNotice('Inicio publicado.')
    } catch (error) {
      setProblem(error.message)
    } finally {
      setPending(false)
    }
  }

  const selectedBanner = banners.find(({ characterId }) => characterId === selected) ?? banners[0]
  const previewCharacter = characters.find(({ Id }) => Id === selectedBanner?.characterId)
  const previewUrl = selectedBanner?.image?.url || (selectedBanner?.path && bannerUrl(selectedBanner.path))
  const canPublish = dirty && banners.every(({ path, image }) => path || image)
  return <section className="editor-main editor-home-banners" hidden={!active} aria-labelledby="editor-home-title">
    <div className="editor-toolbar">
      <div className="editor-document"><h2 id="editor-home-title">Inicio</h2></div>
      {ready && <div className="editor-toolbar-actions">
        <p className="editor-status" role="status">{pending ? 'Procesando…' : notice || (dirty ? 'Cambios sin publicar' : 'Al día')}</p>
        <button type="button" className="editor-primary" disabled={!canPublish || pending} onClick={publish}>Publicar cambios</button>
      </div>}
    </div>
    {problem && <p className="editor-inline-error" role="alert">{problem}</p>}
    {!ready && !problem && <p role="status">Cargando banners…</p>}
    {ready && <>
      <div className="editor-banner-list">
        <h3>Banners <span>{banners.length} de {maximum}</span></h3>
        {banners.map((banner, index) => {
          const { characterId } = banner
          const label = people.find(({ id }) => id === characterId)?.name ?? `Personaje ${characterId}`
          return <div className="editor-banner-row" key={characterId}>
            <button type="button" aria-pressed={selectedBanner?.characterId === characterId} onClick={() => setSelected(characterId)}>
              {label}{!banner.path && !banner.image && ' · Falta imagen'}
            </button>
            <button type="button" aria-label={`Subir ${label}`} disabled={pending || index === 0} onClick={() => move(index, -1)}>Subir</button>
            <button type="button" aria-label={`Bajar ${label}`} disabled={pending || index === banners.length - 1} onClick={() => move(index, 1)}>Bajar</button>
            <button type="button" aria-label={`Retirar ${label}`} disabled={pending} onClick={() => change(banners.filter((item) => item.characterId !== characterId))}>Retirar</button>
          </div>
        })}
        {banners.length < maximum ? <div className="editor-banner-add">
          <label>Personaje <select value={newCharacter} onChange={(event) => setNewCharacter(event.target.value)} disabled={pending}>
            <option value="">Elegir personaje</option>
            {people.filter(({ id }) => !banners.some(({ characterId }) => characterId === id))
              .map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
          </select></label>
          <button type="button" disabled={!newCharacter || pending} onClick={add}>Añadir banner</button>
        </div> : <p>Para añadir otro personaje, retira uno de los tres banners.</p>}
      </div>
      {selectedBanner && <div className="editor-banner-preview">
        <h3>Vista previa{previewCharacter && ` de ${previewCharacter.Name}`}</h3>
        <label>{previewUrl ? 'Reemplazar imagen' : 'Subir imagen'}
          <input type="file" accept="image/*" disabled={pending} onChange={(event) => upload(event, selectedBanner.characterId)} />
        </label>
        <div className="editor-banner-attribution">
          <label>Crédito (opcional)<input type="text" maxLength={120} value={selectedBanner.credit ?? ''} disabled={pending}
            onChange={(event) => update(selectedBanner.characterId, { credit: event.target.value })} /></label>
          <label>Origen (opcional)<input type="url" maxLength={500} value={selectedBanner.source ?? ''} disabled={pending}
            onChange={(event) => update(selectedBanner.characterId, { source: event.target.value })} /></label>
        </div>
        {previewUrl && previewCharacter ? <>
          <div className="editor-banner-position">
            {selectedBanner.zoom != null && <>
              <label>Zoom <input type="range" min="100" max="300" value={selectedBanner.zoom} disabled={pending}
                onChange={(event) => update(selectedBanner.characterId, { zoom: Number(event.target.value) })} />
                <output>{selectedBanner.zoom} %</output>
              </label>
              <label>Horizontal <input type="range" min="0" max="100" value={selectedBanner.x} disabled={pending || !axes.horizontal}
                onChange={(event) => update(selectedBanner.characterId, { x: Number(event.target.value) })} /></label>
              <label>Vertical <input type="range" min="0" max="100" value={selectedBanner.y} disabled={pending || !axes.vertical}
                onChange={(event) => update(selectedBanner.characterId, { y: Number(event.target.value) })} /></label>
            </>}
            <button type="button" disabled={pending} onClick={() => update(selectedBanner.characterId, fullImage)}>
              {selectedBanner.zoom == null ? 'Usar imagen completa' : 'Restablecer encuadre'}
            </button>
            <label><input type="checkbox" checked={selectedBanner.flipped} disabled={pending}
              onChange={(event) => update(selectedBanner.characterId, { flipped: event.target.checked })} /> Voltear horizontalmente</label>
          </div>
          <div className="app home-page">
            <Launches key={selectedBanner.characterId} characters={[previewCharacter]} preview onAxesChange={setAxes}
              wallpapers={{ [selectedBanner.characterId]: { ...selectedBanner, url: previewUrl } }} />
          </div>
        </> : <p>Elige una imagen para previsualizar el banner.</p>}
      </div>}
    </>}
  </section>
}
